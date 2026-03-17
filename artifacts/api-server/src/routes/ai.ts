import { Router, type IRouter } from "express";
import { sql, gte, like, ilike } from "drizzle-orm";
import { db, productsTable, salesTable, customersTable, customerTransactionsTable } from "@workspace/db";

const router: IRouter = Router();

const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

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
        generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
      }),
    });
    const data = await response.json() as any;
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "عذراً، لم أستطع معالجة طلبك.";
  } catch {
    return "عذراً، حدث خطأ في الاتصال بالذكاء الاصطناعي.";
  }
}

// Find customer by name (fuzzy)
async function findCustomerByName(name: string) {
  const all = await db.select().from(customersTable);
  const normalized = name.trim().toLowerCase();
  // Exact match first
  let found = all.find(c => c.name.toLowerCase() === normalized);
  if (found) return found;
  // Partial match
  found = all.find(c => c.name.toLowerCase().includes(normalized) || normalized.includes(c.name.toLowerCase()));
  return found || null;
}

// ─── /api/ai/chat ───────────────────────────────────────────────────────────
router.post("/ai/chat", async (req, res): Promise<void> => {
  const { message, context } = req.body;
  if (!message) {
    res.status(400).json({ error: "Message required" });
    return;
  }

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

  const customers = await db.select({ name: customersTable.name, balance: customersTable.balance }).from(customersTable);
  const topDebtors = customers.filter(c => c.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 3);

  const businessContext = `
أنت مساعد ذكي متخصص في إدارة متاجر البقالة والسوبرماركت.
أنت تتحدث باللغة العربية فقط. كن مختصراً ومفيداً في إجاباتك.

معلومات المتجر الحالية:
- مبيعات اليوم: ${Number(todaySalesRes[0]?.total || 0).toFixed(2)} ر.س (${todaySalesRes[0]?.count || 0} معاملة)
- منتجات تحت الحد الأدنى: ${lowStockRes[0]?.count || 0} منتج
- أكبر المديونين: ${topDebtors.map(c => `${c.name} (${c.balance} ر.س)`).join(', ') || 'لا يوجد'}
${context ? `\nسياق إضافي: ${context}` : ""}

رسالة المستخدم: ${message}
  `;

  const reply = await callGemini(businessContext);

  const suggestions = [
    "ما هي أكثر المنتجات مبيعاً؟",
    "أظهر لي تقرير اليوم",
    "ما هي المنتجات التي ستنفد قريباً؟",
    "كيف يمكنني زيادة الأرباح؟",
    "من لديه أكبر دين؟",
  ];

  res.json({ reply, suggestions, action: null });
});

// ─── /api/ai/action ─────────────────────────────────────────────────────────
// Understands Arabic voice commands and executes them in the database
router.post("/ai/action", async (req, res): Promise<void> => {
  const { message } = req.body;
  if (!message) {
    res.status(400).json({ error: "Message required" });
    return;
  }

  // Get current customers for context
  const customers = await db.select({ id: customersTable.id, name: customersTable.name, balance: customersTable.balance }).from(customersTable);
  const customersList = customers.length > 0
    ? customers.map(c => `id:${c.id} | الاسم: "${c.name}" | الرصيد: ${c.balance} ر.س`).join('\n')
    : "لا يوجد عملاء مسجلون بعد";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todaySalesRes = await db
    .select({ total: sql<number>`coalesce(sum(${salesTable.totalAmount}), 0)`, count: sql<number>`count(*)` })
    .from(salesTable)
    .where(gte(salesTable.createdAt, today));

  const lowStockRes = await db
    .select({ name: productsTable.name, quantity: productsTable.quantity })
    .from(productsTable)
    .where(sql`${productsTable.quantity} <= ${productsTable.minQuantity}`)
    .limit(5);

  const actionPrompt = `
أنت نظام ذكي لتحليل أوامر إدارة متجر بقالة. حلّل الأمر التالي وأعد JSON فقط بدون أي نص أو markdown.

قائمة العملاء المسجلين حالياً:
${customersList}

معلومات المتجر:
- مبيعات اليوم: ${Number(todaySalesRes[0]?.total || 0).toFixed(2)} ر.س (${todaySalesRes[0]?.count || 0} معاملة)
- منتجات ناقصة: ${lowStockRes.map(p => p.name).join(', ') || 'لا يوجد'}

الأمر الصوتي: "${message}"

قواعد التحليل:
- "أضف عميل / سجل عميل / عميل جديد" → add_customer
- "سجل دين / عليه دين / اشترى بالدين / خذ بالدين / دين على" → add_debt  
- "دفع / سدد / خلص / سداد / تسديد" → add_payment
- أي سؤال إخباري → query

أعد JSON بأحد هذه الأشكال فقط:

{"action":"add_customer","name":"اسم العميل","phone":"رقم الهاتف أو null"}

{"action":"add_debt","customer_id": رقم أو null,"customer_name":"اسم العميل","amount": رقم,"description":"وصف ما اشتراه"}

{"action":"add_payment","customer_id": رقم أو null,"customer_name":"اسم العميل","amount": رقم,"description":"وصف"}

{"action":"query","reply":"إجابة مفيدة بالعربية عن السؤال مستخدماً بيانات المتجر الحالية"}

مهم: أعد JSON صالحاً فقط، بدون backticks أو markdown أو أي نص زائد.
`;

  const apiKey = process.env.GEMINI_API_KEY;
  let parsedAction: any = null;

  if (apiKey) {
    try {
      const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: actionPrompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 512 },
        }),
      });
      const data = await response.json() as any;
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      // Clean markdown fences if present
      const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsedAction = JSON.parse(cleaned);
    } catch (e) {
      parsedAction = null;
    }
  }

  // If AI couldn't parse, fall back to basic keyword detection
  if (!parsedAction) {
    parsedAction = fallbackParse(message, customers);
  }

  if (!parsedAction) {
    res.json({ success: false, reply: "لم أفهم الأمر. حاول مثلاً: 'سجل دين على محمد 50 ريال' أو 'أضف عميل اسمه أحمد'" });
    return;
  }

  // ── Execute the action ────────────────────────────────────────────────────
  try {
    if (parsedAction.action === "query") {
      res.json({ success: true, reply: parsedAction.reply || "لم أجد إجابة.", actionType: "query" });
      return;
    }

    if (parsedAction.action === "add_customer") {
      if (!parsedAction.name) {
        res.json({ success: false, reply: "لم أتعرف على اسم العميل. حاول مرة أخرى وذكر الاسم بوضوح." });
        return;
      }
      // Check if already exists
      const existing = await findCustomerByName(parsedAction.name);
      if (existing) {
        res.json({ success: true, reply: `العميل "${existing.name}" موجود مسبقاً في النظام برصيد ${existing.balance} ر.س.`, actionType: "add_customer", data: existing });
        return;
      }
      const [customer] = await db.insert(customersTable).values({
        name: parsedAction.name,
        phone: parsedAction.phone || null,
        balance: 0,
      }).returning();
      res.json({ success: true, reply: `✅ تم إضافة العميل "${customer.name}" بنجاح!`, actionType: "add_customer", data: customer });
      return;
    }

    if (parsedAction.action === "add_debt") {
      if (!parsedAction.amount || parsedAction.amount <= 0) {
        res.json({ success: false, reply: "لم أتعرف على المبلغ. حاول مثلاً: 'سجل على محمد دين 50 ريال'" });
        return;
      }

      // Find or create customer
      let customer = parsedAction.customer_id
        ? customers.find(c => c.id === parsedAction.customer_id) || null
        : null;

      if (!customer && parsedAction.customer_name) {
        const found = await findCustomerByName(parsedAction.customer_name);
        if (found) {
          const full = await db.select().from(customersTable).where(sql`${customersTable.id} = ${found.id}`);
          customer = full[0] || null;
        }
      }

      // Auto-create customer if not found
      if (!customer && parsedAction.customer_name) {
        const [newCust] = await db.insert(customersTable).values({
          name: parsedAction.customer_name,
          balance: 0,
        }).returning();
        customer = newCust;
      }

      if (!customer) {
        res.json({ success: false, reply: `لم أجد العميل في النظام. حدّد الاسم بوضوح أو أضفه أولاً.` });
        return;
      }

      const fullCustomer = await db.select().from(customersTable).where(sql`${customersTable.id} = ${(customer as any).id}`);
      const c = fullCustomer[0];
      const balanceBefore = c.balance;
      const newBalance = c.balance + parsedAction.amount;

      const [updated] = await db.update(customersTable)
        .set({ balance: newBalance })
        .where(sql`${customersTable.id} = ${c.id}`)
        .returning();

      await db.insert(customerTransactionsTable).values({
        customerId: c.id,
        type: "debt",
        amount: parsedAction.amount,
        description: parsedAction.description || "دين مضاف بالأمر الصوتي",
        balanceBefore,
        balanceAfter: newBalance,
      });

      res.json({
        success: true,
        reply: `✅ تم تسجيل دين ${parsedAction.amount} ر.س على "${c.name}"\nالرصيد السابق: ${balanceBefore} ر.س\nالرصيد الجديد: ${newBalance} ر.س`,
        actionType: "add_debt",
        data: updated,
      });
      return;
    }

    if (parsedAction.action === "add_payment") {
      if (!parsedAction.amount || parsedAction.amount <= 0) {
        res.json({ success: false, reply: "لم أتعرف على المبلغ. حاول مثلاً: 'محمد دفع 30 ريال'" });
        return;
      }

      let customer: any = parsedAction.customer_id
        ? customers.find(c => c.id === parsedAction.customer_id) || null
        : null;

      if (!customer && parsedAction.customer_name) {
        customer = await findCustomerByName(parsedAction.customer_name);
      }

      if (!customer) {
        res.json({ success: false, reply: `لم أجد العميل "${parsedAction.customer_name || ''}" في النظام.` });
        return;
      }

      const fullCustomer = await db.select().from(customersTable).where(sql`${customersTable.id} = ${customer.id}`);
      const c = fullCustomer[0];
      const balanceBefore = c.balance;
      const newBalance = c.balance - parsedAction.amount;

      const [updated] = await db.update(customersTable)
        .set({ balance: newBalance })
        .where(sql`${customersTable.id} = ${c.id}`)
        .returning();

      await db.insert(customerTransactionsTable).values({
        customerId: c.id,
        type: "payment",
        amount: parsedAction.amount,
        description: parsedAction.description || "تسديد بالأمر الصوتي",
        balanceBefore,
        balanceAfter: newBalance,
      });

      res.json({
        success: true,
        reply: `✅ تم تسجيل دفعة ${parsedAction.amount} ر.س من "${c.name}"\nالرصيد السابق: ${balanceBefore} ر.س\nالرصيد الجديد: ${newBalance} ر.س`,
        actionType: "add_payment",
        data: updated,
      });
      return;
    }

    res.json({ success: false, reply: "لم أتعرف على نوع الأمر. جرب: 'أضف عميل'، 'سجل دين'، أو 'سجل دفعة'" });
  } catch (e: any) {
    console.error("Voice action error:", e);
    res.status(500).json({ success: false, reply: "حدث خطأ أثناء تنفيذ الأمر. حاول مرة أخرى." });
  }
});

// Basic keyword fallback (no AI needed)
function fallbackParse(text: string, customers: any[]): any | null {
  const t = text.toLowerCase().trim();

  // Add customer
  if (t.includes("أضف عميل") || t.includes("سجل عميل") || t.includes("عميل جديد")) {
    const nameMatch = text.match(/اسمه\s+(\S+)|عميل\s+(\S+)/);
    const name = nameMatch?.[1] || nameMatch?.[2] || null;
    if (name) return { action: "add_customer", name, phone: null };
  }

  // Add debt
  const debtKeywords = ["دين", "بالدين", "بالآجل", "بالأجل", "خذ", "اشترى", "سجل على", "عليه"];
  if (debtKeywords.some(k => t.includes(k))) {
    const amountMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:ريال|ر\.س|رس)?/);
    const amount = amountMatch ? parseFloat(amountMatch[1]) : null;
    if (amount) {
      const cust = customers.find(c => text.includes(c.name));
      return {
        action: "add_debt",
        customer_id: cust?.id || null,
        customer_name: cust?.name || null,
        amount,
        description: "دين بالأمر الصوتي"
      };
    }
  }

  // Payment
  const payKeywords = ["دفع", "سدد", "سداد", "تسديد", "خلص", "سوّى"];
  if (payKeywords.some(k => t.includes(k))) {
    const amountMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:ريال|ر\.س|رس)?/);
    const amount = amountMatch ? parseFloat(amountMatch[1]) : null;
    if (amount) {
      const cust = customers.find(c => text.includes(c.name));
      return {
        action: "add_payment",
        customer_id: cust?.id || null,
        customer_name: cust?.name || null,
        amount,
        description: "تسديد بالأمر الصوتي"
      };
    }
  }

  return null;
}

// ─── /api/ai/analyze ────────────────────────────────────────────────────────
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
