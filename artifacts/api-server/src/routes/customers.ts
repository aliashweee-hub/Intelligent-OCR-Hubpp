import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, customersTable, customerTransactionsTable } from "@workspace/db";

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
  await db.delete(customerTransactionsTable).where(eq(customerTransactionsTable.customerId, id));
  await db.delete(customersTable).where(eq(customersTable.id, id));
  res.sendStatus(204);
});

// Get customer transactions history
router.get("/customers/:id/transactions", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const transactions = await db
    .select()
    .from(customerTransactionsTable)
    .where(eq(customerTransactionsTable.customerId, id))
    .orderBy(sql`${customerTransactionsTable.createdAt} desc`);
  res.json(transactions);
});

// Add payment (reduces debt)
router.post("/customers/:id/payments", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { amount, description } = req.body;
  if (!amount || amount <= 0) {
    res.status(400).json({ error: "Valid amount required" });
    return;
  }
  const [existing] = await db.select().from(customersTable).where(eq(customersTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  const balanceBefore = existing.balance;
  const newBalance = existing.balance - amount;
  const [customer] = await db
    .update(customersTable)
    .set({ balance: newBalance })
    .where(eq(customersTable.id, id))
    .returning();

  await db.insert(customerTransactionsTable).values({
    customerId: id,
    type: "payment",
    amount,
    description: description || "تسديد دين",
    balanceBefore,
    balanceAfter: newBalance,
  });

  res.status(201).json(customer);
});

// Add manual debt
router.post("/customers/:id/debts", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { amount, description } = req.body;
  if (!amount || amount <= 0) {
    res.status(400).json({ error: "Valid amount required" });
    return;
  }
  const [existing] = await db.select().from(customersTable).where(eq(customersTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  const balanceBefore = existing.balance;
  const newBalance = existing.balance + amount;
  const [customer] = await db
    .update(customersTable)
    .set({ balance: newBalance })
    .where(eq(customersTable.id, id))
    .returning();

  await db.insert(customerTransactionsTable).values({
    customerId: id,
    type: "debt",
    amount,
    description: description || "دين مضاف يدوياً",
    balanceBefore,
    balanceAfter: newBalance,
  });

  res.status(201).json(customer);
});

export default router;
