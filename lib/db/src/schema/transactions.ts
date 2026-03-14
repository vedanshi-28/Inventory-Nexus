import { pgTable, text, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { warehousesTable } from "./warehouses";
import { productsTable } from "./products";

export const transactionsTable = pgTable("transactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  type: text("type").notNull(), // receipt, delivery, transfer, adjustment
  reference: text("reference"),
  status: text("status").notNull().default("waiting"), // draft, waiting, ready, done, cancelled
  userId: text("user_id").notNull().references(() => usersTable.id),
  fromWarehouseId: text("from_warehouse_id").references(() => warehousesTable.id),
  toWarehouseId: text("to_warehouse_id").references(() => warehousesTable.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const transactionItemsTable = pgTable("transaction_items", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  transactionId: text("transaction_id").notNull().references(() => transactionsTable.id),
  productId: text("product_id").notNull().references(() => productsTable.id),
  quantity: integer("quantity").notNull(),
  unitCost: real("unit_cost"),
});

export const insertTransactionSchema = createInsertSchema(transactionsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTransactionItemSchema = createInsertSchema(transactionItemsTable).omit({
  id: true,
});

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type InsertTransactionItem = z.infer<typeof insertTransactionItemSchema>;
export type Transaction = typeof transactionsTable.$inferSelect;
export type TransactionItem = typeof transactionItemsTable.$inferSelect;
