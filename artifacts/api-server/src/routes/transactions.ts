import { Router } from "express";
import { requireAuth } from "../lib/auth.js";
import { getTransactionsWithDetails } from "../lib/transactions.js";

const router = Router();

router.get("/export", requireAuth, async (req, res) => {
  try {
    const { type, status, warehouseId, productId, dateFrom, dateTo } = req.query;
    const transactions = await getTransactionsWithDetails({
      type: type as string,
      status: status as string,
      warehouseId: warehouseId as string,
      productId: productId as string,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
    });

    const headers = ["Date", "Type", "Reference", "Status", "From Warehouse", "To Warehouse", "Items Summary", "User"];
    const rows = transactions.map((t) => {
      const itemsSummary = t.items.map((i) => `${i.productName} x${i.quantity}`).join("; ");
      return [
        new Date(t.createdAt).toISOString().split("T")[0],
        t.type,
        t.reference || "",
        t.status,
        t.fromWarehouseName || "",
        t.toWarehouseName || "",
        itemsSummary,
        t.userName || "",
      ];
    });

    const csv = [headers, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=transactions.csv");
    res.send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const { type, status, warehouseId, productId, dateFrom, dateTo } = req.query;
    const transactions = await getTransactionsWithDetails({
      type: type as string,
      status: status as string,
      warehouseId: warehouseId as string,
      productId: productId as string,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
    });
    res.json(transactions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
