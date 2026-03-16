import { pgTable, text, serial, timestamp, doublePrecision, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nameAr: text("name_ar"),
  barcode: text("barcode"),
  categoryId: integer("category_id"),
  costPrice: doublePrecision("cost_price").notNull().default(0),
  sellPrice: doublePrecision("sell_price").notNull().default(0),
  quantity: doublePrecision("quantity").notNull().default(0),
  minQuantity: doublePrecision("min_quantity").notNull().default(5),
  unit: text("unit").notNull().default("قطعة"),
  description: text("description"),
  imageUrl: text("image_url"),
  expiryDate: text("expiry_date"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;
