import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { connectToDatabase } from "../db.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

export async function loginAdmin(req, res, next) {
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
    return res.json({ token, email: ADMIN_EMAIL.trim().toLowerCase() });
  } catch (error) {
    return next(error);
  }
}

export async function getDashboard(_req, res, next) {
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

    return res.json({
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
    return next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const { name, category, price, previousPrice, image, badge, description, rating, stock } =
      req.body;
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedDescription = typeof description === "string" ? description.trim() : "";
    let imageUrl;

    try {
      imageUrl = new URL(image);
    } catch {
      return res.status(400).json({ message: "Enter a valid product image URL." });
    }

    if (
      !trimmedName ||
      trimmedName.length > 120 ||
      !["Home", "Accessories", "Lifestyle"].includes(category) ||
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0 ||
      (previousPrice !== null &&
        previousPrice !== undefined &&
        (typeof previousPrice !== "number" ||
          !Number.isFinite(previousPrice) ||
          previousPrice < 0)) ||
      imageUrl.protocol !== "https:" ||
      trimmedDescription.length < 5 ||
      trimmedDescription.length > 1000 ||
      (badge !== undefined && (typeof badge !== "string" || badge.length > 40)) ||
      (rating !== undefined &&
        (typeof rating !== "number" || !Number.isFinite(rating) || rating < 0 || rating > 5)) ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return res.status(400).json({
        message:
          "Check the product name, category, price, HTTPS image URL, description, rating, and stock.",
      });
    }

    await connectToDatabase();
    const product = await Product.create({
      name: trimmedName,
      category,
      price,
      previousPrice: previousPrice ?? null,
      image: imageUrl.href,
      badge: badge?.trim() || "",
      description: trimmedDescription,
      rating: rating ?? 5,
      stock,
    });

    return res.status(201).json({
      product: {
        _id: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        previousPrice: product.previousPrice,
        image: product.image,
        badge: product.badge,
        description: product.description,
        rating: product.rating,
        stock: product.stock,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateOrderStatus(req, res, next) {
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
    return res.json({ order });
  } catch (error) {
    return next(error);
  }
}
