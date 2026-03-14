import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken, requireAuth, getUserFromToken } from "../lib/auth.js";

const router = Router();

router.post("/signup", async (req, res) => {
  try {
    const { email, password, name, role } = req.body;
    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required" });
      return;
    }

    const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ message: "Email already in use" });
      return;
    }

    const hashed = await bcrypt.hash(password, 10);
    const [user] = await db.insert(usersTable).values({
      email,
      password: hashed,
      name: name || null,
      role: role === "manager" ? "manager" : "staff",
    }).returning();

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);

    if (!user) {
      res.json({ message: "If that email exists, an OTP has been sent" });
      return;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 15 * 60 * 1000);

    await db.update(usersTable)
      .set({ resetToken: otp, resetTokenExpiry: expiry, updatedAt: new Date() })
      .where(eq(usersTable.id, user.id));

    console.log(`OTP for ${email}: ${otp}`);
    res.json({ message: "If that email exists, an OTP has been sent", otp });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      res.status(400).json({ message: "Email, OTP, and new password are required" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user || user.resetToken !== otp) {
      res.status(400).json({ message: "Invalid or expired OTP" });
      return;
    }

    if (!user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
      res.status(400).json({ message: "OTP has expired" });
      return;
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.update(usersTable)
      .set({ password: hashed, resetToken: null, resetTokenExpiry: null, updatedAt: new Date() })
      .where(eq(usersTable.id, user.id));

    res.json({ message: "Password reset successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, user.id)).limit(1);
    if (!dbUser) {
      res.status(404).json({ message: "User not found" });
      return;
    }
    res.json({ id: dbUser.id, email: dbUser.email, name: dbUser.name, role: dbUser.role, createdAt: dbUser.createdAt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/profile", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { name, currentPassword, newPassword } = req.body;

    const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, user.id)).limit(1);
    if (!dbUser) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const updates: Record<string, any> = { updatedAt: new Date() };
    if (name !== undefined) updates.name = name;

    if (newPassword) {
      if (!currentPassword) {
        res.status(400).json({ message: "Current password required" });
        return;
      }
      const valid = await bcrypt.compare(currentPassword, dbUser.password);
      if (!valid) {
        res.status(400).json({ message: "Current password is incorrect" });
        return;
      }
      updates.password = await bcrypt.hash(newPassword, 10);
    }

    const [updated] = await db.update(usersTable).set(updates).where(eq(usersTable.id, user.id)).returning();
    res.json({ id: updated.id, email: updated.email, name: updated.name, role: updated.role, createdAt: updated.createdAt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
