import { pgTable, text, integer, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { productsTable } from "./products";
import { warehousesTable } from "./warehouses";

export const stockTable = pgTable("stock", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  productId: text("product_id").notNull().references(() => productsTable.id),
  warehouseId: text("warehouse_id").notNull().references(() => warehousesTable.id),
  quantity: integer("quantity").notNull().default(0),
}, (t) => [unique().on(t.productId, t.warehouseId)]);

export const insertStockSchema = createInsertSchema(stockTable).omit({
  id: true,
});

export type InsertStock = z.infer<typeof insertStockSchema>;
export type Stock = typeof stockTable.$inferSelect;
