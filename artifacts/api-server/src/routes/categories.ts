import { Router } from "express";
import { db } from "@workspace/db";
import { categoriesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireManager } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (_req, res) => {
  try {
    const categories = await db.select().from(categoriesTable).orderBy(categoriesTable.name);
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/", requireAuth, requireManager, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      res.status(400).json({ message: "Name is required" });
      return;
    }
    const [cat] = await db.insert(categoriesTable).values({ name, description }).returning();
    res.status(201).json(cat);
  } catch (err: any) {
    if (err.code === "23505") {
      res.status(400).json({ message: "Category name already exists" });
      return;
    }
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/:id", requireAuth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const [cat] = await db.update(categoriesTable)
      .set({ name, description, updatedAt: new Date() })
      .where(eq(categoriesTable.id, id))
      .returning();
    if (!cat) {
      res.status(404).json({ message: "Category not found" });
      return;
    }
    res.json(cat);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/:id", requireAuth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
    res.json({ message: "Category deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
