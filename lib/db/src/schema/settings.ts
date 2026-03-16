import { pgTable, text, serial, doublePrecision, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  storeName: text("store_name").notNull().default("متجري"),
  storePhone: text("store_phone"),
  storeAddress: text("store_address"),
  currency: text("currency").notNull().default("ر.س"),
  language: text("language").notNull().default("ar"),
  taxRate: doublePrecision("tax_rate").notNull().default(15),
  lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
  theme: text("theme").notNull().default("dark"),
  voiceEnabled: boolean("voice_enabled").notNull().default(true),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
