import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    previousPrice: { type: Number, default: null, min: 0 },
    image: { type: String, required: true },
    badge: { type: String, default: "" },
    description: { type: String, required: true },
    rating: { type: Number, default: 5, min: 0, max: 5 },
    stock: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export default mongoose.models.Product || mongoose.model("Product", productSchema);
