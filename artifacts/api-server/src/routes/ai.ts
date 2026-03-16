import { Router, type IRouter } from "express";
import { sql, lte, gte } from "drizzle-orm";
import { db, productsTable, salesTable, saleItemsTable } from "@workspace/db";

const router: IRouter = Router();

const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return "مرحباً! أنا مساعدك الذكي لإدارة المتجر. يرجى إضافة مفتاح Gemini API لتفعيل الذكاء الاصطناعي الكامل.";
  }

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
      }),
    });
    const data = await response.json() as any;
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "عذراً، لم أستطع معالجة طلبك.";
  } catch {
    return "عذراً، حدث خطأ في الاتصال بالذكاء الاصطناعي.";
  }
}

router.post("/ai/chat", async (req, res): Promise<void> => {
  const { message, context } = req.body;
  if (!message) {
    res.status(400).json({ error: "Message required" });
    return;
  }

  // Get current business context for AI
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todaySalesRes = await db
    .select({ total: sql<number>`coalesce(sum(${salesTable.totalAmount}), 0)`, count: sql<number>`count(*)` })
    .from(salesTable)
    .where(gte(salesTable.createdAt, today));

  const lowStockRes = await db
    .select({ count: sql<number>`count(*)` })
    .from(productsTable)
    .where(sql`${productsTable.quantity} <= ${productsTable.minQuantity}`);

  const businessContext = `
أنت مساعد ذكي متخصص في إدارة متاجر البقالة والسوبرماركت.
أنت تتحدث باللغة العربية فقط. كن مختصراً ومفيداً.

معلومات المتجر الحالية:
- مبيعات اليوم: ${Number(todaySalesRes[0]?.total || 0).toFixed(2)} ر.س (${todaySalesRes[0]?.count || 0} معاملة)
- منتجات تحت الحد الأدنى: ${lowStockRes[0]?.count || 0} منتج
${context ? `\nسياق إضافي: ${context}` : ""}

رسالة المستخدم: ${message}
  `;

  const reply = await callGemini(businessContext);

  const suggestions = [
    "ما هي أكثر المنتجات مبيعاً؟",
    "أظهر لي تقرير اليوم",
    "ما هي المنتجات التي ستنفد قريباً؟",
    "كيف يمكنني زيادة الأرباح؟",
    "أضف منتج جديد",
  ];

  res.json({ reply, suggestions, action: null });
});

router.get("/ai/analyze", async (_req, res): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const lowStockProducts = await db
    .select({ id: productsTable.id, name: productsTable.name, quantity: productsTable.quantity, minQuantity: productsTable.minQuantity })
    .from(productsTable)
    .where(sql`${productsTable.quantity} <= ${productsTable.minQuantity}`)
    .limit(5);

  const weekSales = await db
    .select({ total: sql<number>`coalesce(sum(${salesTable.totalAmount}), 0)`, count: sql<number>`count(*)` })
    .from(salesTable)
    .where(gte(salesTable.createdAt, weekAgo));

  const todaySales = await db
    .select({ total: sql<number>`coalesce(sum(${salesTable.totalAmount}), 0)` })
    .from(salesTable)
    .where(gte(salesTable.createdAt, today));

  const insights = [];

  if (lowStockProducts.length > 0) {
    for (const product of lowStockProducts.slice(0, 3)) {
      insights.push({
        type: "warning",
        title: "مخزون منخفض",
        message: `المنتج "${product.name}" وصل إلى ${product.quantity} ${product.quantity === 0 ? "- نفد المخزون!" : `وهو أقل من الحد الأدنى ${product.minQuantity}`}`,
        priority: product.quantity === 0 ? "high" : "medium",
      });
    }
  }

  const weekTotal = Number(weekSales[0]?.total || 0);
  const weekCount = Number(weekSales[0]?.count || 0);
  const todayTotal = Number(todaySales[0]?.total || 0);

  if (weekTotal > 0) {
    const dailyAvg = weekTotal / 7;
    insights.push({
      type: "info",
      title: "تحليل المبيعات الأسبوعية",
      message: `متوسط المبيعات اليومية هذا الأسبوع: ${dailyAvg.toFixed(2)} ر.س (إجمالي ${weekCount} معاملة)`,
      priority: "normal",
    });
  }

  if (todayTotal > 0) {
    insights.push({
      type: "success",
      title: "أداء اليوم",
      message: `تم تحقيق مبيعات بقيمة ${todayTotal.toFixed(2)} ر.س اليوم. ${todayTotal > weekTotal / 7 ? "أداء ممتاز فوق المتوسط!" : "حاول تحسين المبيعات."}`,
      priority: "normal",
    });
  }

  const recommendations = [
    lowStockProducts.length > 0 ? `أعد طلب ${lowStockProducts.length} منتج قريباً لتجنب نفاد المخزون` : "المخزون في حالة جيدة",
    "تابع المنتجات الأكثر مبيعاً لضمان توفرها دائماً",
    "راجع أسعار البيع دورياً لضمان هامش ربح مناسب",
    "اجمع بيانات العملاء لبناء قاعدة عملاء وفية",
  ];

  res.json({ insights, recommendations });
});

export default router;
