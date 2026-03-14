import { Router } from "express";
import { db } from "@workspace/db";
import { transactionsTable, transactionItemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { getTransactionsWithDetails, updateStock } from "../lib/transactions.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const { status } = req.query;
    const transactions = await getTransactionsWithDetails({
      type: "transfer",
      status: status as string,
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
    const { reference, fromWarehouseId, toWarehouseId, notes, items } = req.body;

    if (!fromWarehouseId || !toWarehouseId || !items || items.length === 0) {
      res.status(400).json({ message: "From warehouse, to warehouse, and items are required" });
      return;
    }

    const ref = reference || `TRF-${Date.now()}`;
    const [tx] = await db.insert(transactionsTable).values({
      type: "transfer",
      reference: ref,
      status: "waiting",
      userId: user.id,
      fromWarehouseId,
      toWarehouseId,
      notes,
    }).returning();

    for (const item of items) {
      await db.insert(transactionItemsTable).values({
        transactionId: tx.id,
        productId: item.productId,
        quantity: item.quantity,
      });
    }

    const all = await getTransactionsWithDetails({ type: "transfer" });
    res.status(201).json(all.find((t) => t.id === tx.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/:id/validate", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const [tx] = await db.select().from(transactionsTable).where(eq(transactionsTable.id, id)).limit(1);
    if (!tx) { res.status(404).json({ message: "Not found" }); return; }
    if (tx.status === "done" || tx.status === "cancelled") {
      res.status(400).json({ message: `Cannot validate a ${tx.status} transfer` }); return;
    }

    const items = await db.select().from(transactionItemsTable).where(eq(transactionItemsTable.transactionId, id));
    for (const item of items) {
      await updateStock(item.productId, tx.fromWarehouseId!, -item.quantity);
      await updateStock(item.productId, tx.toWarehouseId!, item.quantity);
    }

    const [updated] = await db.update(transactionsTable)
      .set({ status: "done", updatedAt: new Date() })
      .where(eq(transactionsTable.id, id))
      .returning();

    const all = await getTransactionsWithDetails({ type: "transfer" });
    res.json(all.find((t) => t.id === updated.id));
  } catch (err: any) {
    console.error(err);
    res.status(400).json({ message: err.message || "Internal server error" });
  }
});

router.post("/:id/cancel", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const [updated] = await db.update(transactionsTable)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(transactionsTable.id, id))
      .returning();
    if (!updated) { res.status(404).json({ message: "Not found" }); return; }
    const all = await getTransactionsWithDetails({ type: "transfer" });
    res.json(all.find((t) => t.id === updated.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
