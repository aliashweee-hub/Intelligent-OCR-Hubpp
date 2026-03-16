import { Router, type IRouter } from "express";
import { eq, gte, lte, and, sql } from "drizzle-orm";
import { db, expensesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/expenses", async (req, res): Promise<void> => {
  const { startDate, endDate } = req.query;
  const conditions = [];
  if (startDate) conditions.push(gte(expensesTable.createdAt, new Date(startDate as string)));
  if (endDate) {
    const end = new Date(endDate as string);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(expensesTable.createdAt, end));
  }

  const expenses = await db
    .select()
    .from(expensesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${expensesTable.createdAt} desc`);

  res.json(expenses);
});

router.post("/expenses", async (req, res): Promise<void> => {
  const { title, amount, category, notes } = req.body;
  if (!title || !amount) {
    res.status(400).json({ error: "Title and amount required" });
    return;
  }
  const [expense] = await db.insert(expensesTable).values({ title, amount, category, notes }).returning();
  res.status(201).json(expense);
});

router.delete("/expenses/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(expensesTable).where(eq(expensesTable.id, id));
  res.sendStatus(204);
});

export default router;
