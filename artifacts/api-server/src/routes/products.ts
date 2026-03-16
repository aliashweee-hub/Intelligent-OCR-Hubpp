import { Router, type IRouter } from "express";
import { eq, ilike, and, lte, sql } from "drizzle-orm";
import { db, productsTable, categoriesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/products", async (req, res): Promise<void> => {
  const { search, categoryId, lowStock } = req.query;
  const conditions = [];

  if (search && typeof search === "string") {
    conditions.push(
      sql`(${ilike(productsTable.name, `%${search}%`)} OR ${ilike(productsTable.barcode, `%${search}%`)} OR ${ilike(productsTable.nameAr, `%${search}%`)})`
    );
  }
  if (categoryId) {
    conditions.push(eq(productsTable.categoryId, parseInt(categoryId as string, 10)));
  }
  if (lowStock === "true") {
    conditions.push(lte(productsTable.quantity, productsTable.minQuantity));
  }

  const products = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      nameAr: productsTable.nameAr,
      barcode: productsTable.barcode,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      costPrice: productsTable.costPrice,
      sellPrice: productsTable.sellPrice,
      quantity: productsTable.quantity,
      minQuantity: productsTable.minQuantity,
      unit: productsTable.unit,
      description: productsTable.description,
      imageUrl: productsTable.imageUrl,
      expiryDate: productsTable.expiryDate,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
      updatedAt: productsTable.updatedAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(productsTable.name);

  res.json(products);
});

router.post("/products", async (req, res): Promise<void> => {
  const { name, nameAr, barcode, categoryId, costPrice, sellPrice, quantity, minQuantity, unit, description, imageUrl, expiryDate } = req.body;
  if (!name) {
    res.status(400).json({ error: "Name is required" });
    return;
  }
  const [product] = await db.insert(productsTable).values({
    name, nameAr, barcode, categoryId, costPrice, sellPrice, quantity, minQuantity, unit, description, imageUrl, expiryDate,
  }).returning();
  const full = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      nameAr: productsTable.nameAr,
      barcode: productsTable.barcode,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      costPrice: productsTable.costPrice,
      sellPrice: productsTable.sellPrice,
      quantity: productsTable.quantity,
      minQuantity: productsTable.minQuantity,
      unit: productsTable.unit,
      description: productsTable.description,
      imageUrl: productsTable.imageUrl,
      expiryDate: productsTable.expiryDate,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
      updatedAt: productsTable.updatedAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, product.id));
  res.status(201).json(full[0]);
});

router.get("/products/barcode/:barcode", async (req, res): Promise<void> => {
  const barcode = Array.isArray(req.params.barcode) ? req.params.barcode[0] : req.params.barcode;
  const [product] = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      nameAr: productsTable.nameAr,
      barcode: productsTable.barcode,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      costPrice: productsTable.costPrice,
      sellPrice: productsTable.sellPrice,
      quantity: productsTable.quantity,
      minQuantity: productsTable.minQuantity,
      unit: productsTable.unit,
      description: productsTable.description,
      imageUrl: productsTable.imageUrl,
      expiryDate: productsTable.expiryDate,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
      updatedAt: productsTable.updatedAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.barcode, barcode));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(product);
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [product] = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      nameAr: productsTable.nameAr,
      barcode: productsTable.barcode,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      costPrice: productsTable.costPrice,
      sellPrice: productsTable.sellPrice,
      quantity: productsTable.quantity,
      minQuantity: productsTable.minQuantity,
      unit: productsTable.unit,
      description: productsTable.description,
      imageUrl: productsTable.imageUrl,
      expiryDate: productsTable.expiryDate,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
      updatedAt: productsTable.updatedAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, id));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(product);
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const updates: Record<string, unknown> = {};
  const fields = ["name", "nameAr", "barcode", "categoryId", "costPrice", "sellPrice", "quantity", "minQuantity", "unit", "description", "imageUrl", "expiryDate", "isActive"];
  for (const f of fields) {
    if (req.body[f] !== undefined && req.body[f] !== null) updates[f] = req.body[f];
  }
  const [product] = await db.update(productsTable).set(updates as any).where(eq(productsTable.id, id)).returning();
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  const full = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      nameAr: productsTable.nameAr,
      barcode: productsTable.barcode,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      costPrice: productsTable.costPrice,
      sellPrice: productsTable.sellPrice,
      quantity: productsTable.quantity,
      minQuantity: productsTable.minQuantity,
      unit: productsTable.unit,
      description: productsTable.description,
      imageUrl: productsTable.imageUrl,
      expiryDate: productsTable.expiryDate,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
      updatedAt: productsTable.updatedAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, id));
  res.json(full[0]);
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.sendStatus(204);
});

export default router;
