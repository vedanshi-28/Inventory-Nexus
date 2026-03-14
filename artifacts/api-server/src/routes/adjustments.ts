import { Router } from "express";
import { db } from "@workspace/db";
import { transactionsTable, transactionItemsTable } from "@workspace/db";
import { requireAuth } from "../lib/auth.js";
import { getTransactionsWithDetails, setStock } from "../lib/transactions.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const { warehouseId } = req.query;
    const transactions = await getTransactionsWithDetails({
      type: "adjustment",
      warehouseId: warehouseId as string,
    });
    res.json(transactions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { reference, warehouseId, notes, items } = req.body;

    if (!warehouseId || !items || items.length === 0) {
      res.status(400).json({ message: "Warehouse and items are required" });
      return;
    }

    const ref = reference || `ADJ-${Date.now()}`;
    const [tx] = await db.insert(transactionsTable).values({
      type: "adjustment",
      reference: ref,
      status: "done",
      userId: user.id,
      toWarehouseId: warehouseId,
      notes,
    }).returning();

    for (const item of items) {
      await db.insert(transactionItemsTable).values({
        transactionId: tx.id,
        productId: item.productId,
        quantity: item.quantity,
      });
      await setStock(item.productId, warehouseId, item.quantity);
    }

    const all = await getTransactionsWithDetails({ type: "adjustment" });
    res.status(201).json(all.find((t) => t.id === tx.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
