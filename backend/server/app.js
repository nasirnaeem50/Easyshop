import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { catalog } from "../shared/catalog.js";
import { connectToDatabase } from "./db.js";
import Order from "./models/Order.js";
import Product from "./models/Product.js";

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);
app.use(express.json({ limit: "32kb" }));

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

app.use((error, _req, res, _next) => {
  console.error("API request failed:", error.message);
  res.status(error.status || 503).json({
    message: error.message || "The service is temporarily unavailable.",
  });
});

export default app;
