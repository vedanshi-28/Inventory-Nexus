import { db } from "@workspace/db";
import {
  transactionsTable,
  transactionItemsTable,
  stockTable,
  productsTable,
  warehousesTable,
  usersTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";

export async function getTransactionsWithDetails(filters?: {
  type?: string;
  status?: string;
  warehouseId?: string;
  productId?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const transactions = await db.select().from(transactionsTable).orderBy(transactionsTable.createdAt);

  const items = await db
    .select({
      id: transactionItemsTable.id,
      transactionId: transactionItemsTable.transactionId,
      productId: transactionItemsTable.productId,
      productName: productsTable.name,
      productSku: productsTable.sku,
      quantity: transactionItemsTable.quantity,
      unitCost: transactionItemsTable.unitCost,
    })
    .from(transactionItemsTable)
    .leftJoin(productsTable, eq(transactionItemsTable.productId, productsTable.id));

  const users = await db.select().from(usersTable);
  const warehouses = await db.select().from(warehousesTable);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const warehouseMap = new Map(warehouses.map((w) => [w.id, w]));
  const itemMap = new Map<string, typeof items>();

  for (const item of items) {
    if (!itemMap.has(item.transactionId)) itemMap.set(item.transactionId, []);
    itemMap.get(item.transactionId)!.push(item);
  }

  let result = transactions.map((t) => {
    const user = userMap.get(t.userId);
    const fromWarehouse = t.fromWarehouseId ? warehouseMap.get(t.fromWarehouseId) : null;
    const toWarehouse = t.toWarehouseId ? warehouseMap.get(t.toWarehouseId) : null;
    const txItems = itemMap.get(t.id) || [];

    return {
      id: t.id,
      type: t.type,
      reference: t.reference,
      status: t.status,
      userId: t.userId,
      userName: user?.name || user?.email || null,
      fromWarehouseId: t.fromWarehouseId,
      fromWarehouseName: fromWarehouse?.name || null,
      toWarehouseId: t.toWarehouseId,
      toWarehouseName: toWarehouse?.name || null,
      notes: t.notes,
      items: txItems.map((i) => ({
        id: i.id,
        productId: i.productId,
        productName: i.productName || "",
        productSku: i.productSku || "",
        quantity: i.quantity,
        unitCost: i.unitCost,
      })),
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    };
  });

  if (filters?.type) result = result.filter((t) => t.type === filters.type);
  if (filters?.status) result = result.filter((t) => t.status === filters.status);
  if (filters?.warehouseId) {
    result = result.filter(
      (t) => t.fromWarehouseId === filters.warehouseId || t.toWarehouseId === filters.warehouseId
    );
  }
  if (filters?.productId) {
    result = result.filter((t) => t.items.some((i) => i.productId === filters.productId));
  }
  if (filters?.dateFrom) {
    const from = new Date(filters.dateFrom);
    result = result.filter((t) => t.createdAt >= from);
  }
  if (filters?.dateTo) {
    const to = new Date(filters.dateTo);
    to.setHours(23, 59, 59, 999);
    result = result.filter((t) => t.createdAt <= to);
  }

  return result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function updateStock(productId: string, warehouseId: string, delta: number): Promise<void> {
  const existing = await db
    .select()
    .from(stockTable)
    .where(and(eq(stockTable.productId, productId), eq(stockTable.warehouseId, warehouseId)))
    .limit(1);

  if (existing.length === 0) {
    if (delta < 0) throw new Error("Cannot decrease stock below zero");
    await db.insert(stockTable).values({ productId, warehouseId, quantity: delta });
  } else {
    const newQty = existing[0].quantity + delta;
    if (newQty < 0) throw new Error(`Insufficient stock for product ${productId} in warehouse ${warehouseId}`);
    await db.update(stockTable)
      .set({ quantity: newQty })
      .where(eq(stockTable.id, existing[0].id));
  }
}

export async function setStock(productId: string, warehouseId: string, quantity: number): Promise<void> {
  const existing = await db
    .select()
    .from(stockTable)
    .where(and(eq(stockTable.productId, productId), eq(stockTable.warehouseId, warehouseId)))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(stockTable).values({ productId, warehouseId, quantity });
  } else {
    await db.update(stockTable)
      .set({ quantity })
      .where(eq(stockTable.id, existing[0].id));
  }
}
