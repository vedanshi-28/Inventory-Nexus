import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";

const JWT_SECRET = process.env.JWT_SECRET || "coreinventory-secret-key-change-in-prod";

export interface JWTPayload {
  id: string;
  email: string;
  role: string;
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, JWT_SECRET) as JWTPayload;
}

export function getUserFromToken(req: Request): JWTPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.split(" ")[1];
  try {
    return verifyToken(token);
  } catch {
    return null;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const user = getUserFromToken(req);
  if (!user) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
  (req as any).user = user;
  next();
}

export function requireManager(req: Request, res: Response, next: NextFunction): void {
  const user = (req as any).user as JWTPayload;
  if (!user || user.role !== "manager") {
    res.status(403).json({ message: "Forbidden: Manager access required" });
    return;
  }
  next();
}
