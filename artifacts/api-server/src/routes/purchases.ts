import { Router, type IRouter } from "express";
import { eq, gte, lte, and, sql } from "drizzle-orm";
import { db, purchasesTable, purchaseItemsTable, productsTable, suppliersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/purchases", async (req, res): Promise<void> => {
  const { supplierId, startDate, endDate } = req.query;
  const conditions = [];
  if (supplierId) conditions.push(eq(purchasesTable.supplierId, parseInt(supplierId as string, 10)));
  if (startDate) conditions.push(gte(purchasesTable.createdAt, new Date(startDate as string)));
  if (endDate) {
    const end = new Date(endDate as string);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(purchasesTable.createdAt, end));
  }

  const purchases = await db
    .select({
      id: purchasesTable.id,
      supplierId: purchasesTable.supplierId,
      supplierName: suppliersTable.name,
      totalAmount: purchasesTable.totalAmount,
      paidAmount: purchasesTable.paidAmount,
      status: purchasesTable.status,
      invoiceNumber: purchasesTable.invoiceNumber,
      notes: purchasesTable.notes,
      createdAt: purchasesTable.createdAt,
    })
    .from(purchasesTable)
    .leftJoin(suppliersTable, eq(purchasesTable.supplierId, suppliersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${purchasesTable.createdAt} desc`);

  res.json(purchases);
});

router.post("/purchases", async (req, res): Promise<void> => {
  const { supplierId, paidAmount, invoiceNumber, notes, items } = req.body;
  if (!items || !items.length) {
    res.status(400).json({ error: "Items are required" });
    return;
  }

  const totalAmount = items.reduce((sum: number, item: any) => sum + item.quantity * item.unitCost, 0);

  const [purchase] = await db.insert(purchasesTable).values({
    supplierId: supplierId || null,
    totalAmount,
    paidAmount,
    invoiceNumber,
    notes,
    status: "completed",
  }).returning();

  for (const item of items) {
    await db.insert(purchaseItemsTable).values({
      purchaseId: purchase.id,
      productId: item.productId,
      quantity: item.quantity,
      unitCost: item.unitCost,
      total: item.quantity * item.unitCost,
    });
    // Increase stock and update cost price
    await db
      .update(productsTable)
      .set({ quantity: sql`${productsTable.quantity} + ${item.quantity}`, costPrice: item.unitCost })
      .where(eq(productsTable.id, item.productId));
  }

  // If not fully paid, add to supplier balance (debt to supplier)
  if (supplierId && paidAmount < totalAmount) {
    const debt = totalAmount - paidAmount;
    await db
      .update(suppliersTable)
      .set({ balance: sql`${suppliersTable.balance} + ${debt}` })
      .where(eq(suppliersTable.id, supplierId));
  }

  const result = await db
    .select({
      id: purchasesTable.id,
      supplierId: purchasesTable.supplierId,
      supplierName: suppliersTable.name,
      totalAmount: purchasesTable.totalAmount,
      paidAmount: purchasesTable.paidAmount,
      status: purchasesTable.status,
      invoiceNumber: purchasesTable.invoiceNumber,
      notes: purchasesTable.notes,
      createdAt: purchasesTable.createdAt,
    })
    .from(purchasesTable)
    .leftJoin(suppliersTable, eq(purchasesTable.supplierId, suppliersTable.id))
    .where(eq(purchasesTable.id, purchase.id));

  res.status(201).json(result[0]);
});

router.get("/purchases/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [purchase] = await db
    .select({
      id: purchasesTable.id,
      supplierId: purchasesTable.supplierId,
      supplierName: suppliersTable.name,
      totalAmount: purchasesTable.totalAmount,
      paidAmount: purchasesTable.paidAmount,
      status: purchasesTable.status,
      invoiceNumber: purchasesTable.invoiceNumber,
      notes: purchasesTable.notes,
      createdAt: purchasesTable.createdAt,
    })
    .from(purchasesTable)
    .leftJoin(suppliersTable, eq(purchasesTable.supplierId, suppliersTable.id))
    .where(eq(purchasesTable.id, id));

  if (!purchase) {
    res.status(404).json({ error: "Purchase not found" });
    return;
  }

  const purchaseItems = await db
    .select({
      productId: purchaseItemsTable.productId,
      productName: productsTable.name,
      quantity: purchaseItemsTable.quantity,
      unitCost: purchaseItemsTable.unitCost,
      total: purchaseItemsTable.total,
    })
    .from(purchaseItemsTable)
    .leftJoin(productsTable, eq(purchaseItemsTable.productId, productsTable.id))
    .where(eq(purchaseItemsTable.purchaseId, id));

  res.json({ ...purchase, items: purchaseItems });
});

export default router;
