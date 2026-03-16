import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, customersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/customers", async (_req, res): Promise<void> => {
  const customers = await db.select().from(customersTable).orderBy(customersTable.name);
  res.json(customers);
});

router.post("/customers", async (req, res): Promise<void> => {
  const { name, phone, email, address, notes } = req.body;
  if (!name) {
    res.status(400).json({ error: "Name is required" });
    return;
  }
  const [customer] = await db.insert(customersTable).values({ name, phone, email, address, notes }).returning();
  res.status(201).json(customer);
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, id));
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  res.json(customer);
});

router.patch("/customers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { name, phone, email, address, notes } = req.body;
  const [customer] = await db.update(customersTable).set({ name, phone, email, address, notes }).where(eq(customersTable.id, id)).returning();
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  res.json(customer);
});

router.delete("/customers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(customersTable).where(eq(customersTable.id, id));
  res.sendStatus(204);
});

router.post("/customers/:id/payments", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { amount } = req.body;
  if (!amount || amount <= 0) {
    res.status(400).json({ error: "Valid amount required" });
    return;
  }
  const [existing] = await db.select().from(customersTable).where(eq(customersTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  const newBalance = existing.balance - amount;
  const [customer] = await db.update(customersTable).set({ balance: newBalance }).where(eq(customersTable.id, id)).returning();
  res.status(201).json(customer);
});

export default router;
