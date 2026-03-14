import { Router } from "express";
import { db } from "@workspace/db";
import {
  productsTable,
  stockTable,
  transactionsTable,
  transactionItemsTable,
  categoriesTable,
} from "@workspace/db";
import { eq, and, gte } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router = Router();

router.get("/kpis", requireAuth, async (_req, res) => {
  try {
    const products = await db.select().from(productsTable);
    const stock = await db.select().from(stockTable);
    const transactions = await db.select().from(transactionsTable);

    const totalProducts = products.length;

    const stockByProduct = new Map<string, number>();
    for (const s of stock) {
      stockByProduct.set(s.productId, (stockByProduct.get(s.productId) || 0) + s.quantity);
    }

    const lowStockItems = products.filter((p) => {
      const total = stockByProduct.get(p.id) || 0;
      return total <= (p.reorderLevel ?? 0);
    }).length;

    const pendingReceipts = transactions.filter(
      (t) => t.type === "receipt" && (t.status === "waiting" || t.status === "ready")
    ).length;

    const pendingDeliveries = transactions.filter(
      (t) => t.type === "delivery" && (t.status === "waiting" || t.status === "ready")
    ).length;

    const scheduledTransfers = transactions.filter(
      (t) => t.type === "transfer" && (t.status === "waiting" || t.status === "ready")
    ).length;

    const totalStockValue = products.reduce((sum, p) => {
      const qty = stockByProduct.get(p.id) || 0;
      return sum + qty * (p.cost || 0);
    }, 0);

    res.json({ totalProducts, lowStockItems, pendingReceipts, pendingDeliveries, scheduledTransfers, totalStockValue });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/charts", requireAuth, async (_req, res) => {
  try {
    const products = await db.select().from(productsTable);
    const stock = await db.select().from(stockTable);
    const categories = await db.select().from(categoriesTable);
    const transactions = await db.select().from(transactionsTable);
    const items = await db.select().from(transactionItemsTable);

    // Stock value by category
    const catMap = new Map(categories.map((c) => [c.id, c.name]));
    const stockByProduct = new Map<string, number>();
    for (const s of stock) {
      stockByProduct.set(s.productId, (stockByProduct.get(s.productId) || 0) + s.quantity);
    }

    const catValueMap = new Map<string, number>();
    for (const p of products) {
      const catName = catMap.get(p.categoryId) || "Unknown";
      const qty = stockByProduct.get(p.id) || 0;
      const value = qty * (p.cost || 0);
      catValueMap.set(catName, (catValueMap.get(catName) || 0) + value);
    }

    const stockByCategory = Array.from(catValueMap.entries()).map(([category, value]) => ({ category, value }));

    // Movements over last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const recentTxns = transactions.filter(
      (t) => t.status === "done" && t.createdAt >= sevenDaysAgo && (t.type === "receipt" || t.type === "delivery")
    );

    const movementsMap = new Map<string, { incoming: number; outgoing: number }>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().split("T")[0];
      movementsMap.set(key, { incoming: 0, outgoing: 0 });
    }

    const itemsByTxn = new Map<string, typeof items>();
    for (const item of items) {
      if (!itemsByTxn.has(item.transactionId)) itemsByTxn.set(item.transactionId, []);
      itemsByTxn.get(item.transactionId)!.push(item);
    }

    for (const tx of recentTxns) {
      const dateKey = tx.createdAt.toISOString().split("T")[0];
      const txItems = itemsByTxn.get(tx.id) || [];
      const totalQty = txItems.reduce((sum, i) => sum + i.quantity, 0);
      const entry = movementsMap.get(dateKey);
      if (entry) {
        if (tx.type === "receipt") entry.incoming += totalQty;
        else if (tx.type === "delivery") entry.outgoing += totalQty;
      }
    }

    const movementsOverTime = Array.from(movementsMap.entries()).map(([date, data]) => ({
      date,
      incoming: data.incoming,
      outgoing: data.outgoing,
    }));

    // Low stock items (top 5)
    const lowStockItems = products
      .map((p) => ({
        name: p.name,
        sku: p.sku,
        totalStock: stockByProduct.get(p.id) || 0,
        reorderLevel: p.reorderLevel ?? 0,
      }))
      .filter((p) => p.totalStock <= p.reorderLevel)
      .sort((a, b) => a.totalStock - b.totalStock)
      .slice(0, 5);

    res.json({ stockByCategory, movementsOverTime, lowStockItems });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
