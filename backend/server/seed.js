import "dotenv/config";
import mongoose from "mongoose";
import { catalog } from "../shared/catalog.js";
import { connectToDatabase } from "./db.js";
import Product from "./models/Product.js";

try {
  await connectToDatabase();
  const count = await Product.countDocuments();
  if (count > 0) {
    console.log(`Seed skipped: ${count} products already exist.`);
  } else {
    await Product.insertMany(catalog);
    console.log(`Seeded ${catalog.length} EasyShop products.`);
  }
} catch (error) {
  console.error("Product seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
