import "dotenv/config";
import mongoose from "mongoose";
import { catalog } from "../shared/catalog.js";
import { connectToDatabase } from "./db.js";
import Product from "./models/Product.js";

try {
  await connectToDatabase();
  const existingProducts = await Product.find({
    name: { $in: catalog.map((product) => product.name) },
  })
    .select("name")
    .lean();
  const existingNames = new Set(existingProducts.map((product) => product.name));
  const newProducts = catalog.filter((product) => !existingNames.has(product.name));

  if (newProducts.length) await Product.insertMany(newProducts);
  console.log(
    `Seed complete: added ${newProducts.length} products; ${existingProducts.length} already existed.`,
  );
} catch (error) {
  console.error("Product seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
