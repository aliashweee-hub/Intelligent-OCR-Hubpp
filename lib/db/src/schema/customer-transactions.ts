import { pgTable, text, serial, timestamp, doublePrecision, integer } from "drizzle-orm/pg-core";
import { customersTable } from "./customers";

export const customerTransactionsTable = pgTable("customer_transactions", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customersTable.id),
  type: text("type").notNull(), // 'debt' | 'payment' | 'sale'
  amount: doublePrecision("amount").notNull(),
  description: text("description"),
  reference: text("reference"),
  balanceBefore: doublePrecision("balance_before").notNull().default(0),
  balanceAfter: doublePrecision("balance_after").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CustomerTransaction = typeof customerTransactionsTable.$inferSelect;
