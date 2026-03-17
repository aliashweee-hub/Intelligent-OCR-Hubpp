import { Router, type IRouter } from "express";
import { eq, gte, lte, and, sql } from "drizzle-orm";
import { db, salesTable, saleItemsTable, productsTable, customersTable, customerTransactionsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/sales", async (req, res): Promise<void> => {
  const { startDate, endDate, customerId } = req.query;
  const conditions = [];
  if (startDate) conditions.push(gte(salesTable.createdAt, new Date(startDate as string)));
  if (endDate) {
    const end = new Date(endDate as string);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(salesTable.createdAt, end));
  }
  if (customerId) conditions.push(eq(salesTable.customerId, parseInt(customerId as string, 10)));

  const sales = await db
    .select({
      id: salesTable.id,
      customerId: salesTable.customerId,
      customerName: customersTable.name,
      totalAmount: salesTable.totalAmount,
      discount: salesTable.discount,
      paidAmount: salesTable.paidAmount,
      paymentMethod: salesTable.paymentMethod,
      status: salesTable.status,
      notes: salesTable.notes,
      createdAt: salesTable.createdAt,
    })
    .from(salesTable)
    .leftJoin(customersTable, eq(salesTable.customerId, customersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${salesTable.createdAt} desc`);

  res.json(sales);
});

router.post("/sales", async (req, res): Promise<void> => {
  const { customerId, discount = 0, paidAmount, paymentMethod, notes, items } = req.body;
  if (!items || !items.length) {
    res.status(400).json({ error: "Items are required" });
    return;
  }

  const totalAmount = items.reduce((sum: number, item: any) => {
    return sum + (item.quantity * item.unitPrice) - (item.discount || 0);
  }, 0) - discount;

  const [sale] = await db.insert(salesTable).values({
    customerId: customerId || null,
    totalAmount,
    discount,
    paidAmount,
    paymentMethod,
    notes,
    status: "completed",
  }).returning();

  for (const item of items) {
    const itemTotal = (item.quantity * item.unitPrice) - (item.discount || 0);
    await db.insert(saleItemsTable).values({
      saleId: sale.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discount: item.discount || 0,
      total: itemTotal,
    });
    // Decrease stock
    await db
      .update(productsTable)
      .set({ quantity: sql`${productsTable.quantity} - ${item.quantity}` })
      .where(eq(productsTable.id, item.productId));
  }

  // If credit sale (paid < total), increase customer balance (debt)
  if (customerId && paidAmount < totalAmount) {
    const debt = totalAmount - paidAmount;
    const [existingCustomer] = await db.select().from(customersTable).where(eq(customersTable.id, customerId));
    const balanceBefore = existingCustomer?.balance || 0;
    const balanceAfter = balanceBefore + debt;
    await db
      .update(customersTable)
      .set({ balance: sql`${customersTable.balance} + ${debt}` })
      .where(eq(customersTable.id, customerId));
    await db.insert(customerTransactionsTable).values({
      customerId,
      type: "sale",
      amount: debt,
      description: `فاتورة بيع #${sale.id}`,
      reference: String(sale.id),
      balanceBefore,
      balanceAfter,
    });
  }

  const result = await db
    .select({
      id: salesTable.id,
      customerId: salesTable.customerId,
      customerName: customersTable.name,
      totalAmount: salesTable.totalAmount,
      discount: salesTable.discount,
      paidAmount: salesTable.paidAmount,
      paymentMethod: salesTable.paymentMethod,
      status: salesTable.status,
      notes: salesTable.notes,
      createdAt: salesTable.createdAt,
    })
    .from(salesTable)
    .leftJoin(customersTable, eq(salesTable.customerId, customersTable.id))
    .where(eq(salesTable.id, sale.id));

  res.status(201).json(result[0]);
});

router.get("/sales/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [sale] = await db
    .select({
      id: salesTable.id,
      customerId: salesTable.customerId,
      customerName: customersTable.name,
      totalAmount: salesTable.totalAmount,
      discount: salesTable.discount,
      paidAmount: salesTable.paidAmount,
      paymentMethod: salesTable.paymentMethod,
      status: salesTable.status,
      notes: salesTable.notes,
      createdAt: salesTable.createdAt,
    })
    .from(salesTable)
    .leftJoin(customersTable, eq(salesTable.customerId, customersTable.id))
    .where(eq(salesTable.id, id));

  if (!sale) {
    res.status(404).json({ error: "Sale not found" });
    return;
  }

  const saleItems = await db
    .select({
      productId: saleItemsTable.productId,
      productName: productsTable.name,
      quantity: saleItemsTable.quantity,
      unitPrice: saleItemsTable.unitPrice,
      discount: saleItemsTable.discount,
      total: saleItemsTable.total,
    })
    .from(saleItemsTable)
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(eq(saleItemsTable.saleId, id));

  res.json({ ...sale, items: saleItems });
});

router.delete("/sales/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(saleItemsTable).where(eq(saleItemsTable.saleId, id));
  await db.delete(salesTable).where(eq(salesTable.id, id));
  res.sendStatus(204);
});

export default router;
