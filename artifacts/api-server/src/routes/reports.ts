import { Router, type IRouter } from "express";
import { gte, lte, and, sql, eq } from "drizzle-orm";
import { db, salesTable, saleItemsTable, productsTable, purchasesTable, expensesTable, customersTable, suppliersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/reports/dashboard", async (_req, res): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  // Today sales
  const todaySalesRes = await db
    .select({ total: sql<number>`coalesce(sum(${salesTable.totalAmount}), 0)`, count: sql<number>`count(*)` })
    .from(salesTable)
    .where(and(gte(salesTable.createdAt, today), lte(salesTable.createdAt, todayEnd)));

  // Monthly sales
  const monthlySalesRes = await db
    .select({ total: sql<number>`coalesce(sum(${salesTable.totalAmount}), 0)` })
    .from(salesTable)
    .where(gte(salesTable.createdAt, monthStart));

  // Today cost (to calculate profit)
  const todayCostRes = await db
    .select({ total: sql<number>`coalesce(sum(${saleItemsTable.quantity} * ${productsTable.costPrice}), 0)` })
    .from(saleItemsTable)
    .leftJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(and(gte(salesTable.createdAt, today), lte(salesTable.createdAt, todayEnd)));

  const monthCostRes = await db
    .select({ total: sql<number>`coalesce(sum(${saleItemsTable.quantity} * ${productsTable.costPrice}), 0)` })
    .from(saleItemsTable)
    .leftJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(gte(salesTable.createdAt, monthStart));

  const productsCountRes = await db.select({ count: sql<number>`count(*)` }).from(productsTable);
  const lowStockRes = await db
    .select({ count: sql<number>`count(*)` })
    .from(productsTable)
    .where(sql`${productsTable.quantity} <= ${productsTable.minQuantity}`);

  const customersCountRes = await db.select({ count: sql<number>`count(*)` }).from(customersTable);
  const suppliersCountRes = await db.select({ count: sql<number>`count(*)` }).from(suppliersTable);

  const receivablesRes = await db
    .select({ total: sql<number>`coalesce(sum(${customersTable.balance}), 0)` })
    .from(customersTable)
    .where(sql`${customersTable.balance} > 0`);

  const payablesRes = await db
    .select({ total: sql<number>`coalesce(sum(${suppliersTable.balance}), 0)` })
    .from(suppliersTable)
    .where(sql`${suppliersTable.balance} > 0`);

  const todaySales = Number(todaySalesRes[0]?.total || 0);
  const todayCost = Number(todayCostRes[0]?.total || 0);
  const monthlySales = Number(monthlySalesRes[0]?.total || 0);
  const monthCost = Number(monthCostRes[0]?.total || 0);

  res.json({
    todaySales,
    todayProfit: todaySales - todayCost,
    monthlySales,
    monthlyProfit: monthlySales - monthCost,
    totalProducts: Number(productsCountRes[0]?.count || 0),
    lowStockCount: Number(lowStockRes[0]?.count || 0),
    totalCustomers: Number(customersCountRes[0]?.count || 0),
    totalSuppliers: Number(suppliersCountRes[0]?.count || 0),
    pendingReceivables: Number(receivablesRes[0]?.total || 0),
    pendingPayables: Number(payablesRes[0]?.total || 0),
    todayTransactions: Number(todaySalesRes[0]?.count || 0),
  });
});

router.get("/reports/sales-chart", async (_req, res): Promise<void> => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const dailySales = await db
    .select({
      date: sql<string>`date(${salesTable.createdAt})`,
      sales: sql<number>`coalesce(sum(${salesTable.totalAmount}), 0)`,
    })
    .from(salesTable)
    .where(gte(salesTable.createdAt, thirtyDaysAgo))
    .groupBy(sql`date(${salesTable.createdAt})`)
    .orderBy(sql`date(${salesTable.createdAt})`);

  const dailyCosts = await db
    .select({
      date: sql<string>`date(${salesTable.createdAt})`,
      cost: sql<number>`coalesce(sum(${saleItemsTable.quantity} * ${productsTable.costPrice}), 0)`,
    })
    .from(saleItemsTable)
    .leftJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(gte(salesTable.createdAt, thirtyDaysAgo))
    .groupBy(sql`date(${salesTable.createdAt})`)
    .orderBy(sql`date(${salesTable.createdAt})`);

  const costMap = new Map(dailyCosts.map(d => [d.date, Number(d.cost)]));

  const chart = dailySales.map(d => ({
    date: d.date,
    sales: Number(d.sales),
    profit: Number(d.sales) - (costMap.get(d.date) || 0),
  }));

  res.json(chart);
});

router.get("/reports/top-products", async (_req, res): Promise<void> => {
  const topProducts = await db
    .select({
      productId: saleItemsTable.productId,
      productName: productsTable.name,
      totalQuantity: sql<number>`sum(${saleItemsTable.quantity})`,
      totalRevenue: sql<number>`sum(${saleItemsTable.total})`,
    })
    .from(saleItemsTable)
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .groupBy(saleItemsTable.productId, productsTable.name)
    .orderBy(sql`sum(${saleItemsTable.total}) desc`)
    .limit(10);

  res.json(topProducts.map(p => ({
    ...p,
    totalQuantity: Number(p.totalQuantity),
    totalRevenue: Number(p.totalRevenue),
  })));
});

router.get("/reports/ledger", async (req, res): Promise<void> => {
  const { startDate, endDate } = req.query;
  const conditions = [];
  const startDt = startDate ? new Date(startDate as string) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const endDt = endDate ? (() => { const d = new Date(endDate as string); d.setHours(23,59,59,999); return d; })() : new Date();

  conditions.push(gte(salesTable.createdAt, startDt));
  conditions.push(lte(salesTable.createdAt, endDt));

  const sales = await db
    .select({
      createdAt: salesTable.createdAt,
      amount: salesTable.totalAmount,
    })
    .from(salesTable)
    .where(and(...conditions))
    .orderBy(salesTable.createdAt);

  const purchaseConditions = [gte(purchasesTable.createdAt, startDt), lte(purchasesTable.createdAt, endDt)];
  const purchases = await db
    .select({ createdAt: purchasesTable.createdAt, amount: purchasesTable.totalAmount })
    .from(purchasesTable)
    .where(and(...purchaseConditions))
    .orderBy(purchasesTable.createdAt);

  const expenseConditions = [gte(expensesTable.createdAt, startDt), lte(expensesTable.createdAt, endDt)];
  const expenses = await db
    .select({ createdAt: expensesTable.createdAt, amount: expensesTable.amount, title: expensesTable.title })
    .from(expensesTable)
    .where(and(...expenseConditions))
    .orderBy(expensesTable.createdAt);

  const entries: any[] = [];

  for (const s of sales) {
    entries.push({
      date: s.createdAt,
      type: "sale",
      description: "مبيعات",
      debit: 0,
      credit: Number(s.amount),
      balance: 0,
      reference: null,
    });
  }

  for (const p of purchases) {
    entries.push({
      date: p.createdAt,
      type: "purchase",
      description: "مشتريات",
      debit: Number(p.amount),
      credit: 0,
      balance: 0,
      reference: null,
    });
  }

  for (const e of expenses) {
    entries.push({
      date: e.createdAt,
      type: "expense",
      description: `مصروف: ${e.title}`,
      debit: Number(e.amount),
      credit: 0,
      balance: 0,
      reference: null,
    });
  }

  entries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let runningBalance = 0;
  for (const entry of entries) {
    runningBalance += entry.credit - entry.debit;
    entry.balance = runningBalance;
  }

  const totalRevenue = entries.filter(e => e.type === "sale").reduce((s, e) => s + e.credit, 0);
  const totalExpenses = entries.filter(e => e.type !== "sale").reduce((s, e) => s + e.debit, 0);

  res.json({
    entries,
    totalRevenue,
    totalExpenses,
    netProfit: totalRevenue - totalExpenses,
  });
});

export default router;
