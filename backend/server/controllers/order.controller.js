import mongoose from "mongoose";
import { connectToDatabase } from "../db.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { getOptionalUserId } from "../middleware/auth.js";

export async function createOrder(req, res, next) {
  try {
    let userId;
    try {
      userId = getOptionalUserId(req);
    } catch {
      return res.status(401).json({ message: "Please sign in again to place this order." });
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

    return res.status(201).json({ message: "Your order has been placed.", orderId: order.id });
  } catch (error) {
    return next(error);
  }
}

export async function listAccountOrders(req, res, next) {
  try {
    await connectToDatabase();
    const orders = await Order.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .select("items total status createdAt")
      .lean();
    return res.json({ orders });
  } catch (error) {
    return next(error);
  }
}
