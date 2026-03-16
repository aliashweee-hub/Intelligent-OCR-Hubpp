import { useState } from "react";
import { useListPurchases, useCreatePurchase, useListSuppliers, useListProducts } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Receipt, X, Trash2 } from "lucide-react";

interface PurchaseItem {
  productId: number;
  productName: string;
  quantity: number;
  unitCost: number;
}

export default function Purchases() {
  const queryClient = useQueryClient();
  const { data: purchases, isLoading } = useListPurchases({});
  const { data: suppliers } = useListSuppliers();
  const { data: products } = useListProducts({});
  const createMutation = useCreatePurchase();

  const [showModal, setShowModal] = useState(false);
  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [paidAmount, setPaidAmount] = useState(0);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<PurchaseItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [qty, setQty] = useState(1);
  const [cost, setCost] = useState(0);

  const totalAmount = items.reduce((s, i) => s + i.quantity * i.unitCost, 0);

  const addItem = () => {
    const product = products?.find(p => p.id === parseInt(selectedProduct));
    if (!product) return;
    setItems(prev => [...prev, { productId: product.id, productName: product.name, quantity: qty, unitCost: cost }]);
    setSelectedProduct("");
    setQty(1);
    setCost(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!items.length) return;
    await createMutation.mutateAsync({
      data: {
        supplierId,
        paidAmount,
        invoiceNumber: invoiceNumber || null,
        notes: notes || null,
        items: items.map(i => ({ productId: i.productId, quantity: i.quantity, unitCost: i.unitCost })),
      },
    });
    queryClient.invalidateQueries({ queryKey: ["/api/purchases"] });
    queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    setShowModal(false);
    setItems([]);
    setPaidAmount(0);
    setSupplierId(null);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">المشتريات</h1>
          <p className="text-muted-foreground mt-1">{purchases?.length || 0} عملية شراء</p>
        </div>
        <button data-testid="button-add-purchase" onClick={() => setShowModal(true)} className="flex items-center gap-2 px-5 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-semibold shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5" />
          فاتورة شراء جديدة
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />)}</div>
      ) : purchases?.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Receipt className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>لا توجد مشتريات مسجلة</p>
        </div>
      ) : (
        <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-muted-foreground">
                <th className="text-right px-6 py-4">التاريخ</th>
                <th className="text-right px-6 py-4">المورد</th>
                <th className="text-right px-6 py-4">رقم الفاتورة</th>
                <th className="text-right px-6 py-4">الإجمالي</th>
                <th className="text-right px-6 py-4">المدفوع</th>
                <th className="text-right px-6 py-4">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {purchases?.map(p => (
                <tr key={p.id} data-testid={`row-purchase-${p.id}`} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 text-muted-foreground">{new Date(p.createdAt).toLocaleDateString("ar-SA")}</td>
                  <td className="px-6 py-4 font-medium">{p.supplierName || "غير محدد"}</td>
                  <td className="px-6 py-4 text-muted-foreground">{p.invoiceNumber || "-"}</td>
                  <td className="px-6 py-4 font-bold text-amber-400">{p.totalAmount.toFixed(2)} ر.س</td>
                  <td className="px-6 py-4">{p.paidAmount.toFixed(2)} ر.س</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${p.paidAmount >= p.totalAmount ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-400"}`}>
                      {p.paidAmount >= p.totalAmount ? "مدفوع بالكامل" : "مدفوع جزئياً"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-white/15 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-white/10 sticky top-0 bg-card z-10">
              <h3 className="text-lg font-bold">فاتورة شراء جديدة</h3>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-white/10"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">المورد</label>
                  <select value={supplierId || ""} onChange={e => setSupplierId(e.target.value ? parseInt(e.target.value) : null)} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none">
                    <option value="">بدون مورد</option>
                    {suppliers?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">رقم الفاتورة</label>
                  <input value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} placeholder="INV-001" className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none" />
                </div>
              </div>

              {/* Add items */}
              <div className="bg-white/5 rounded-xl p-4 space-y-3">
                <h4 className="font-semibold text-sm">إضافة منتجات</h4>
                <div className="grid grid-cols-3 gap-3">
                  <select value={selectedProduct} onChange={e => { setSelectedProduct(e.target.value); const p = products?.find(pr => pr.id === parseInt(e.target.value)); if (p) setCost(p.costPrice); }} className="col-span-3 px-3 py-2 bg-background border border-white/10 rounded-lg text-sm">
                    <option value="">اختر منتج</option>
                    {products?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <div>
                    <label className="text-xs text-muted-foreground">الكمية</label>
                    <input type="number" min="0.1" step="0.1" value={qty} onChange={e => setQty(Number(e.target.value))} className="w-full px-3 py-2 bg-background border border-white/10 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">سعر الشراء</label>
                    <input type="number" min="0" step="0.01" value={cost} onChange={e => setCost(Number(e.target.value))} className="w-full px-3 py-2 bg-background border border-white/10 rounded-lg text-sm" />
                  </div>
                  <button type="button" onClick={addItem} disabled={!selectedProduct} className="mt-4 px-4 py-2 bg-primary/20 text-primary border border-primary/30 rounded-lg text-sm hover:bg-primary/30 transition-colors disabled:opacity-40">
                    إضافة
                  </button>
                </div>
              </div>

              {items.length > 0 && (
                <div className="bg-white/5 rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th className="text-right px-4 py-3 text-muted-foreground">المنتج</th>
                        <th className="text-right px-4 py-3 text-muted-foreground">كمية</th>
                        <th className="text-right px-4 py-3 text-muted-foreground">السعر</th>
                        <th className="text-right px-4 py-3 text-muted-foreground">الإجمالي</th>
                        <th className="px-4 py-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, i) => (
                        <tr key={i} className="border-b border-white/5">
                          <td className="px-4 py-3">{item.productName}</td>
                          <td className="px-4 py-3">{item.quantity}</td>
                          <td className="px-4 py-3">{item.unitCost} ر.س</td>
                          <td className="px-4 py-3 font-semibold">{(item.quantity * item.unitCost).toFixed(2)} ر.س</td>
                          <td className="px-4 py-3">
                            <button type="button" onClick={() => setItems(p => p.filter((_, idx) => idx !== i))} className="text-rose-400 hover:text-rose-300">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-white/5">
                        <td colSpan={3} className="px-4 py-3 font-bold text-left">الإجمالي</td>
                        <td className="px-4 py-3 font-bold text-amber-400">{totalAmount.toFixed(2)} ر.س</td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">المبلغ المدفوع</label>
                  <input type="number" min="0" step="0.01" value={paidAmount} onChange={e => setPaidAmount(Number(e.target.value))} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none" />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">ملاحظات</label>
                  <input value={notes} onChange={e => setNotes(e.target.value)} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none" />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-3 border border-white/15 rounded-xl text-sm font-semibold hover:bg-white/5 transition-colors">إلغاء</button>
                <button type="submit" data-testid="button-submit-purchase" disabled={items.length === 0 || createMutation.isPending} className="flex-1 px-4 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors">
                  {createMutation.isPending ? "جاري الحفظ..." : "حفظ الفاتورة"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
