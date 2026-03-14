import { Router } from "express";
import { db } from "@workspace/db";
import { warehousesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireManager } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (_req, res) => {
  try {
    const warehouses = await db.select().from(warehousesTable).orderBy(warehousesTable.name);
    res.json(warehouses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/", requireAuth, requireManager, async (req, res) => {
  try {
    const { name, location } = req.body;
    if (!name) {
      res.status(400).json({ message: "Name is required" });
      return;
    }
    const [wh] = await db.insert(warehousesTable).values({ name, location }).returning();
    res.status(201).json(wh);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/:id", requireAuth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, location } = req.body;
    const [wh] = await db.update(warehousesTable)
      .set({ name, location, updatedAt: new Date() })
      .where(eq(warehousesTable.id, id))
      .returning();
    if (!wh) {
      res.status(404).json({ message: "Warehouse not found" });
      return;
    }
    res.json(wh);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/:id", requireAuth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(warehousesTable).where(eq(warehousesTable.id, id));
    res.json({ message: "Warehouse deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
