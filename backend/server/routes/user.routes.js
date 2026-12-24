import express from "express";
import { rateLimit } from "express-rate-limit";
import { loginUser, registerUser } from "../controllers/user.controller.js";

const router = express.Router();
const userAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/register", userAuthLimiter, registerUser);
router.post("/login", userAuthLimiter, loginUser);

export default router;
