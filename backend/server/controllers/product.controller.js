import { catalog } from "../../shared/catalog.js";
import { connectToDatabase } from "../db.js";
import Product from "../models/Product.js";

export async function listProducts(_req, res, next) {
  try {
    await connectToDatabase();
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    return res.json(products.length ? products : catalog);
  } catch (error) {
    return next(error);
  }
}
