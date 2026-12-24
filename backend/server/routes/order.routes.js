import express from "express";
import { createOrder, listAccountOrders } from "../controllers/order.controller.js";
import { requireUser } from "../middleware/auth.js";

const router = express.Router();

router.post("/orders", requireUser, createOrder);
router.get("/account/orders", requireUser, listAccountOrders);

export default router;
