import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, settingsTable } from "@workspace/db";

const router: IRouter = Router();

async function ensureSettings() {
  const existing = await db.select().from(settingsTable).limit(1);
  if (existing.length === 0) {
    await db.insert(settingsTable).values({});
  }
}

router.get("/settings", async (_req, res): Promise<void> => {
  await ensureSettings();
  const [settings] = await db.select().from(settingsTable).limit(1);
  res.json(settings);
});

router.patch("/settings", async (req, res): Promise<void> => {
  await ensureSettings();
  const [existing] = await db.select().from(settingsTable).limit(1);
  const updates: Record<string, unknown> = {};
  const fields = ["storeName", "storePhone", "storeAddress", "currency", "language", "taxRate", "lowStockThreshold", "theme", "voiceEnabled"];
  for (const f of fields) {
    if (req.body[f] !== undefined && req.body[f] !== null) updates[f] = req.body[f];
  }
  const [settings] = await db.update(settingsTable).set(updates as any).where(eq(settingsTable.id, existing.id)).returning();
  res.json(settings);
});

export default router;
