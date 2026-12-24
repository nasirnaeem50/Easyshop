import jwt from "jsonwebtoken";
import mongoose from "mongoose";

function readBearerToken(req) {
  const authorization = req.get("authorization") || "";
  return authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
}

function verifyUserToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("User authentication is not configured.");

  const payload = jwt.verify(token, secret, {
    issuer: "easyshop-api",
    audience: "easyshop-customer",
  });
  if (typeof payload === "string" || payload.role !== "customer") {
    throw new Error("Invalid customer token.");
  }
  return payload;
}

export function getOptionalUserId(req) {
  const authorization = req.get("authorization");
  if (!authorization) return null;

  const payload = verifyUserToken(readBearerToken(req));
  if (typeof payload.sub !== "string" || !mongoose.isValidObjectId(payload.sub)) {
    throw new Error("Invalid customer token.");
  }
  return payload.sub;
}

export function requireUser(req, res, next) {
  try {
    const payload = verifyUserToken(readBearerToken(req));
    if (typeof payload.sub !== "string" || !mongoose.isValidObjectId(payload.sub)) {
      return res.status(401).json({ message: "Please sign in to continue." });
    }
    req.userId = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ message: "Please sign in to continue." });
  }
}

export function requireAdmin(req, res, next) {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) {
    return res.status(503).json({ message: "Admin authentication is not configured." });
  }

  const token = readBearerToken(req);
  try {
    const payload = jwt.verify(token, secret, { issuer: "easyshop-api" });
    if (typeof payload === "string" || payload.role !== "admin") {
      return res.status(401).json({ message: "Please sign in as an administrator." });
    }
    req.adminEmail = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ message: "Please sign in as an administrator." });
  }
}

export { verifyUserToken };
