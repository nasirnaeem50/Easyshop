import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { connectToDatabase } from "../db.js";
import User from "../models/User.js";

export async function registerUser(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 80 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Enter your name, a valid email, and a password of 12 to 72 UTF-8 bytes.",
      });
    }
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({ message: "Customer authentication is not configured." });
    }

    await connectToDatabase();
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.exists({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
    });
    const token = jwt.sign({ role: "customer" }, process.env.JWT_SECRET, {
      subject: user.id,
      issuer: "easyshop-api",
      audience: "easyshop-customer",
      expiresIn: "7d",
    });

    return res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    return next(error);
  }
}

export async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;
    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({ message: "Enter a valid email and password." });
    }
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({ message: "Customer authentication is not configured." });
    }

    await connectToDatabase();
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    const token = jwt.sign({ role: "customer" }, process.env.JWT_SECRET, {
      subject: user.id,
      issuer: "easyshop-api",
      audience: "easyshop-customer",
      expiresIn: "7d",
    });
    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    return next(error);
  }
}
