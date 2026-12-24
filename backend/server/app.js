import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { catalog } from "../shared/catalog.js";
import { connectToDatabase } from "./db.js";
import Order from "./models/Order.js";
import Product from "./models/Product.js";
import User from "./models/User.js";

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);
app.use(express.json({ limit: "32kb" }));

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
});

const userAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

function readBearerToken(req) {
  const authorization = req.get("authorization") || "";
  return authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
}

function verifyUserToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("User authentication is not configured.");

  const payload = jwt.verify(token, secret, {
    issuer: "easyshop-api",
    audience: "easyshop-customer",
  });
  if (typeof payload === "string" || payload.role !== "customer") {
    throw new Error("Invalid customer token.");
  }
  return payload;
}

function requireUser(req, res, next) {
  try {
    const payload = verifyUserToken(readBearerToken(req));
    if (typeof payload.sub !== "string" || !mongoose.isValidObjectId(payload.sub)) {
      return res.status(401).json({ message: "Please sign in to continue." });
    }
    req.userId = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ message: "Please sign in to continue." });
  }
}

function requireAdmin(req, res, next) {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) {
    return res.status(503).json({ message: "Admin authentication is not configured." });
  }

  const authorization = req.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";

  try {
    const payload = jwt.verify(token, secret, { issuer: "easyshop-api" });
    if (typeof payload === "string" || payload.role !== "admin") {
      return res.status(401).json({ message: "Please sign in as an administrator." });
    }
    req.adminEmail = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ message: "Please sign in as an administrator." });
  }
}

app.get("/api/health", async (_req, res) => {
  res.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "not connected",
  });
});

app.get("/api/products", async (_req, res, next) => {
  try {
    await connectToDatabase();
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    res.json(products.length ? products : catalog);
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (req, res, next) => {
  try {
    let userId = null;
    const authorization = req.get("authorization");
    if (authorization) {
      let payload;
      try {
        payload = verifyUserToken(readBearerToken(req));
      } catch {
        return res.status(401).json({ message: "Please sign in again to place this order." });
      }
      if (typeof payload.sub !== "string" || !mongoose.isValidObjectId(payload.sub)) {
        return res.status(401).json({ message: "Please sign in again to place this order." });
      }
      userId = payload.sub;
    }

    await connectToDatabase();

    const { name, email, address } = req.body.customer ?? {};
    const requestedItems = req.body.items;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof address !== "string" ||
      !address.trim() ||
      !Array.isArray(requestedItems) ||
      requestedItems.length === 0
    ) {
      return res.status(400).json({ message: "Add valid contact details and at least one item." });
    }

    const productIds = requestedItems.map((item) => item.productId);
    if (
      productIds.some((id) => !mongoose.isValidObjectId(id)) ||
      requestedItems.some(
        (item) => !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99,
      )
    ) {
      return res.status(400).json({ message: "One or more order items are invalid." });
    }

    const products = await Product.find({ _id: { $in: productIds } });
    const productsById = new Map(products.map((product) => [product.id, product]));
    const items = requestedItems.map(({ productId, quantity }) => {
      const product = productsById.get(productId);
      if (!product) {
        const error = new Error("A product in your cart is no longer available.");
        error.status = 400;
        throw error;
      }
      if (quantity > product.stock) {
        const error = new Error(`${product.name} does not have enough stock.`);
        error.status = 400;
        throw error;
      }
      return { product: product._id, name: product.name, quantity, price: product.price };
    });

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const order = await Order.create({
      user: userId,
      customer: { name: name.trim(), email: email.trim(), address: address.trim() },
      items,
      total,
    });

    await Promise.all(
      items.map((item) =>
        Product.updateOne({ _id: item.product }, { $inc: { stock: -item.quantity } }),
      ),
    );

    res.status(201).json({ message: "Your order has been placed.", orderId: order.id });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/register", userAuthLimiter, async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 80 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Enter your name, a valid email, and a password of 12 to 72 UTF-8 bytes.",
      });
    }
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({ message: "Customer authentication is not configured." });
    }

    await connectToDatabase();
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.exists({ email: normalizedEmail });
    if (existingUser) return res.status(409).json({ message: "An account with this email already exists." });

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
    });
    const token = jwt.sign({ role: "customer" }, process.env.JWT_SECRET, {
      subject: user.id,
      issuer: "easyshop-api",
      audience: "easyshop-customer",
      expiresIn: "7d",
    });

    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    next(error);
  }
});

app.post("/api/auth/login", userAuthLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({ message: "Enter a valid email and password." });
    }
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({ message: "Customer authentication is not configured." });
    }

    await connectToDatabase();
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    const token = jwt.sign({ role: "customer" }, process.env.JWT_SECRET, {
      subject: user.id,
      issuer: "easyshop-api",
      audience: "easyshop-customer",
      expiresIn: "7d",
    });
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/account/orders", requireUser, async (req, res, next) => {
  try {
    await connectToDatabase();
    const orders = await Order.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .select("items total status createdAt")
      .lean();
    res.json({ orders });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/login", adminLoginLimiter, async (req, res, next) => {
  try {
    const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, ADMIN_JWT_SECRET } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH || !ADMIN_JWT_SECRET) {
      return res.status(503).json({ message: "Admin authentication is not configured." });
    }

    const { email, password } = req.body;
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({ message: "Enter a valid email and password." });
    }

    const passwordMatches = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);
    if (email.trim().toLowerCase() !== ADMIN_EMAIL.trim().toLowerCase() || !passwordMatches) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    const token = jwt.sign({ role: "admin" }, ADMIN_JWT_SECRET, {
      subject: ADMIN_EMAIL.trim().toLowerCase(),
      issuer: "easyshop-api",
      expiresIn: "8h",
    });

    res.json({ token, email: ADMIN_EMAIL.trim().toLowerCase() });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/dashboard", requireAdmin, async (_req, res, next) => {
  try {
    await connectToDatabase();
    const [productCount, orderCount, placedCount, revenueRows, orders, products] =
      await Promise.all([
        Product.countDocuments(),
        Order.countDocuments(),
        Order.countDocuments({ status: "placed" }),
        Order.aggregate([{ $group: { _id: null, total: { $sum: "$total" } } }]),
        Order.find()
          .sort({ createdAt: -1 })
          .limit(25)
          .select("customer.name customer.email items total status createdAt")
          .lean(),
        Product.find()
          .sort({ createdAt: -1 })
          .limit(50)
          .select("name category price stock")
          .lean(),
      ]);

    res.json({
      stats: {
        productCount,
        orderCount,
        placedCount,
        revenue: revenueRows[0]?.total || 0,
      },
      orders,
      products,
    });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/admin/orders/:orderId/status", requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (
      !mongoose.isValidObjectId(req.params.orderId) ||
      !["placed", "processing", "shipped"].includes(status)
    ) {
      return res.status(400).json({ message: "The order or status is invalid." });
    }

    await connectToDatabase();
    const order = await Order.findByIdAndUpdate(
      req.params.orderId,
      { status },
      { new: true, runValidators: true },
    )
      .select("status")
      .lean();

    if (!order) return res.status(404).json({ message: "Order not found." });
    res.json({ order });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error("API request failed:", error.message);
  res.status(error.status || 503).json({
    message: error.message || "The service is temporarily unavailable.",
  });
});

export default app;
