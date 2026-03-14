import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable, stockTable, categoriesTable, warehousesTable } from "@workspace/db";
import { eq, and, lte, sql, ilike } from "drizzle-orm";
import { requireAuth, requireManager } from "../lib/auth.js";

const router = Router();

async function getProductsWithStock(filters?: { categoryId?: string; warehouseId?: string; lowStock?: boolean; search?: string }) {
  let query = db
    .select({
      id: productsTable.id,
      sku: productsTable.sku,
      name: productsTable.name,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      unit: productsTable.unit,
      reorderLevel: productsTable.reorderLevel,
      cost: productsTable.cost,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id));

  const conditions = [];
  if (filters?.categoryId) conditions.push(eq(productsTable.categoryId, filters.categoryId));
  if (filters?.search) conditions.push(ilike(productsTable.name, `%${filters.search}%`));

  const products = await (conditions.length > 0
    ? query.where(and(...conditions))
    : query);

  const stockData = await db.select({
    productId: stockTable.productId,
    warehouseId: stockTable.warehouseId,
    warehouseName: warehousesTable.name,
    quantity: stockTable.quantity,
  })
    .from(stockTable)
    .leftJoin(warehousesTable, eq(stockTable.warehouseId, warehousesTable.id));

  const stockMap = new Map<string, Array<{ warehouseId: string; warehouseName: string; quantity: number }>>();
  for (const s of stockData) {
    if (!stockMap.has(s.productId)) stockMap.set(s.productId, []);
    stockMap.get(s.productId)!.push({
      warehouseId: s.warehouseId,
      warehouseName: s.warehouseName || "",
      quantity: s.quantity,
    });
  }

  let results = products.map((p) => {
    const stock = stockMap.get(p.id) || [];
    const totalStock = stock.reduce((sum, s) => sum + s.quantity, 0);
    return { ...p, totalStock, stock };
  });

  if (filters?.lowStock) {
    results = results.filter((p) => p.totalStock <= (p.reorderLevel ?? 0));
  }

  if (filters?.warehouseId) {
    results = results.filter((p) => p.stock.some((s) => s.warehouseId === filters.warehouseId));
  }

  return results;
}

router.get("/export", requireAuth, async (req, res) => {
  try {
    const products = await getProductsWithStock();
    const warehouses = await db.select().from(warehousesTable);

    const headers = ["SKU", "Name", "Category", "Unit", "Reorder Level", "Total Stock", "Cost Per Unit",
      ...warehouses.map((w) => `Stock (${w.name})`)];

    const rows = products.map((p) => {
      const warehouseStocks = warehouses.map((w) => {
        const s = p.stock.find((st) => st.warehouseId === w.id);
        return s?.quantity ?? 0;
      });
      return [p.sku, p.name, p.categoryName ?? "", p.unit, p.reorderLevel ?? 0, p.totalStock, p.cost ?? "",
        ...warehouseStocks];
    });

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=products.csv");
    res.send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const { categoryId, warehouseId, lowStock, search } = req.query;
    const products = await getProductsWithStock({
      categoryId: categoryId as string,
      warehouseId: warehouseId as string,
      lowStock: lowStock === "true",
      search: search as string,
    });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/", requireAuth, requireManager, async (req, res) => {
  try {
    const { sku, name, categoryId, unit, reorderLevel, cost, initialStock } = req.body;
    if (!sku || !name || !categoryId || !unit) {
      res.status(400).json({ message: "SKU, name, categoryId, and unit are required" });
      return;
    }

    const [product] = await db.insert(productsTable).values({
      sku, name, categoryId, unit,
      reorderLevel: reorderLevel ?? 0,
      cost: cost ?? null,
    }).returning();

    if (initialStock && Array.isArray(initialStock)) {
      for (const { warehouseId, quantity } of initialStock) {
        if (quantity > 0) {
          await db.insert(stockTable).values({ productId: product.id, warehouseId, quantity });
        }
      }
    }

    const [result] = await getProductsWithStock();
    const finalProducts = await getProductsWithStock();
    const newProduct = finalProducts.find((p) => p.id === product.id);
    res.status(201).json(newProduct);
  } catch (err: any) {
    if (err.code === "23505") {
      res.status(400).json({ message: "SKU already exists" });
      return;
    }
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const products = await getProductsWithStock();
    const product = products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ message: "Product not found" });
      return;
    }
    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/:id", requireAuth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const { sku, name, categoryId, unit, reorderLevel, cost } = req.body;

    const [product] = await db.update(productsTable).set({
      sku, name, categoryId, unit,
      reorderLevel: reorderLevel ?? 0,
      cost: cost ?? null,
      updatedAt: new Date(),
    }).where(eq(productsTable.id, id)).returning();

    if (!product) {
      res.status(404).json({ message: "Product not found" });
      return;
    }

    const allProducts = await getProductsWithStock();
    const updated = allProducts.find((p) => p.id === id);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/:id", requireAuth, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(stockTable).where(eq(stockTable.productId, id));
    await db.delete(productsTable).where(eq(productsTable.id, id));
    res.json({ message: "Product deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
