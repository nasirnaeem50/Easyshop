import express from "express";
import { rateLimit } from "express-rate-limit";
import {
  createProduct,
  getDashboard,
  loginAdmin,
  updateOrderStatus,
} from "../controllers/admin.controller.js";
import { requireAdmin } from "../middleware/auth.js";

const router = express.Router();
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/login", adminLoginLimiter, loginAdmin);
router.get("/dashboard", requireAdmin, getDashboard);
router.post("/products", requireAdmin, createProduct);
router.patch("/orders/:orderId/status", requireAdmin, updateOrderStatus);

export default router;
