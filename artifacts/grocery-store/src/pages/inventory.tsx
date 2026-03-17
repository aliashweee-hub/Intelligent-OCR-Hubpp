import { useState } from "react";
import {
  useListProducts, useCreateProduct, useDeleteProduct, useUpdateProduct,
  useListCategories, getListProductsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Edit, Trash2, Package, X, Save, ScanLine, Image, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCurrency } from "@/lib/currency";
import BarcodeScanner from "@/components/BarcodeScanner";

interface ProductForm {
  name: string; nameAr: string; barcode: string; categoryId: string;
  costPrice: string; sellPrice: string; quantity: string; minQuantity: string;
  unit: string; description: string; imageUrl: string;
}

const EMPTY_FORM: ProductForm = {
  name: "", nameAr: "", barcode: "", categoryId: "",
  costPrice: "", sellPrice: "", quantity: "", minQuantity: "5",
  unit: "قطعة", description: "", imageUrl: "",
};

export default function Inventory() {
  const [search, setSearch] = useState("");
  const [filterLow, setFilterLow] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [scannerOpen, setScannerOpen] = useState(false);
  const { format } = useCurrency();

  const { data: products = [], isLoading } = useListProducts({ search, lowStock: filterLow ? "true" : undefined } as any);
  const { data: categories = [] } = useListCategories();
  const queryClient = useQueryClient();

  const createProduct = useCreateProduct({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }); closeModal(); } }
  });
  const updateProduct = useUpdateProduct({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }); closeModal(); } }
  });
  const deleteProduct = useDeleteProduct({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }) }
  });

  const openCreate = () => { setForm(EMPTY_FORM); setEditId(null); setShowModal(true); };
  const openEdit = (p: any) => {
    setForm({
      name: p.name || "", nameAr: p.nameAr || "", barcode: p.barcode || "",
      categoryId: p.categoryId ? String(p.categoryId) : "",
      costPrice: p.costPrice ? String(p.costPrice) : "",
      sellPrice: p.sellPrice ? String(p.sellPrice) : "",
      quantity: p.quantity ? String(p.quantity) : "",
      minQuantity: p.minQuantity ? String(p.minQuantity) : "5",
      unit: p.unit || "قطعة", description: p.description || "",
      imageUrl: p.imageUrl || "",
    });
    setEditId(p.id);
    setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setEditId(null); setForm(EMPTY_FORM); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: any = {
      name: form.name, nameAr: form.nameAr || null, barcode: form.barcode || null,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      costPrice: Number(form.costPrice), sellPrice: Number(form.sellPrice),
      quantity: Number(form.quantity), minQuantity: Number(form.minQuantity),
      unit: form.unit, description: form.description || null,
      imageUrl: form.imageUrl || null,
    };
    if (editId) {
      updateProduct.mutate({ id: editId, data });
    } else {
      createProduct.mutate({ data });
    }
  };

  const profit = (p: any) => {
    const margin = p.sellPrice - p.costPrice;
    const pct = p.costPrice > 0 ? ((margin / p.costPrice) * 100).toFixed(0) : 0;
    return { margin, pct };
  };

  return (
    <div className="space-y-6">
      <BarcodeScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => { setForm(f => ({ ...f, barcode: code })); setScannerOpen(false); }}
        title="مسح باركود المنتج"
      />

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">إدارة المخزون</h2>
          <p className="text-muted-foreground text-sm mt-1">إضافة وتعديل المنتجات والكميات</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setFilterLow(!filterLow)}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 border transition-all ${
              filterLow ? 'bg-destructive/10 border-destructive/30 text-destructive' : 'bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10'
            }`}
          >
            <AlertTriangle className="w-4 h-4" /> نواقص المخزون
          </button>
          <button
            onClick={openCreate}
            className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5"
          >
            <Plus className="w-5 h-5" /> منتج جديد
          </button>
        </div>
      </div>

      <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/10">
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="ابحث باسم المنتج أو الباركود..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-4 pr-10 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-white/5 text-muted-foreground border-b border-white/10">
              <tr>
                <th className="px-4 py-3 font-semibold">المنتج</th>
                <th className="px-4 py-3 font-semibold">الباركود</th>
                <th className="px-4 py-3 font-semibold">التكلفة</th>
                <th className="px-4 py-3 font-semibold">سعر البيع</th>
                <th className="px-4 py-3 font-semibold">الربح</th>
                <th className="px-4 py-3 font-semibold">الكمية</th>
                <th className="px-4 py-3 font-semibold text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={7} className="px-4 py-3"><div className="h-8 bg-white/5 rounded animate-pulse" /></td></tr>
                ))
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-muted-foreground">
                    <Package className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    {filterLow ? "لا توجد منتجات بمخزون منخفض" : "لا توجد منتجات"}
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const { margin, pct } = profit(product);
                  const isLow = product.quantity <= product.minQuantity;
                  return (
                    <tr key={product.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt={product.name} className="w-9 h-9 rounded-lg object-cover border border-white/10" />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                              <Package className="w-4 h-4 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <div className="font-medium text-foreground">{product.name}</div>
                            {product.categoryName && (
                              <div className="text-xs text-muted-foreground">{product.categoryName}</div>
                            )}
                          </div>
                          {isLow && (
                            <span className="text-[10px] bg-destructive/20 text-destructive px-1.5 py-0.5 rounded-full border border-destructive/30 flex-shrink-0">
                              منخفض
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{product.barcode || '-'}</td>
                      <td className="px-4 py-3 text-rose-400 font-medium">{format(product.costPrice)}</td>
                      <td className="px-4 py-3 text-emerald-400 font-medium">{format(product.sellPrice)}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-bold ${margin >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {format(margin)} ({pct}%)
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-bold px-2.5 py-1 rounded-lg text-sm border ${
                          isLow ? 'bg-destructive/10 border-destructive/20 text-destructive' : 'bg-white/5 border-white/10'
                        }`}>
                          {product.quantity} {product.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEdit(product)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors border border-white/5"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => { if (confirm("هل أنت متأكد من حذف هذا المنتج؟")) deleteProduct.mutate({ id: product.id }); }}
                            className="p-2 rounded-lg bg-white/5 hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors border border-white/5"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={(e) => e.target === e.currentTarget && closeModal()}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0f1729] border border-white/10 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="sticky top-0 bg-[#0f1729] border-b border-white/10 p-5 flex items-center justify-between z-10">
                <h3 className="font-bold text-lg">{editId ? "تعديل المنتج" : "إضافة منتج جديد"}</h3>
                <button onClick={closeModal} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-5">
                {/* Image preview */}
                <div className="flex gap-4">
                  <div className="w-24 h-24 rounded-2xl border border-white/10 bg-white/5 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {form.imageUrl ? (
                      <img src={form.imageUrl} alt="preview" className="w-full h-full object-cover" />
                    ) : (
                      <Image className="w-8 h-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">رابط صورة المنتج</label>
                    <input
                      type="url"
                      value={form.imageUrl}
                      onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))}
                      placeholder="https://..."
                      className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary"
                    />
                    <p className="text-xs text-muted-foreground mt-1">أدخل رابط URL لصورة المنتج</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">اسم المنتج *</label>
                    <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">الاسم بالعربية</label>
                    <input value={form.nameAr} onChange={e => setForm(f => ({ ...f, nameAr: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">الباركود</label>
                    <div className="flex gap-2">
                      <input value={form.barcode} onChange={e => setForm(f => ({ ...f, barcode: e.target.value }))}
                        className="flex-1 px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary font-mono" />
                      <button type="button" onClick={() => setScannerOpen(true)}
                        className="px-3 py-2.5 bg-accent/10 hover:bg-accent/20 border border-accent/20 rounded-xl text-accent transition-colors">
                        <ScanLine className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">الفئة</label>
                    <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary">
                      <option value="">بدون فئة</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">سعر التكلفة *</label>
                    <input required type="number" min="0" step="0.01" value={form.costPrice}
                      onChange={e => setForm(f => ({ ...f, costPrice: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">سعر البيع *</label>
                    <input required type="number" min="0" step="0.01" value={form.sellPrice}
                      onChange={e => setForm(f => ({ ...f, sellPrice: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">الكمية *</label>
                    <input required type="number" min="0" value={form.quantity}
                      onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">حد التنبيه</label>
                    <input type="number" min="0" value={form.minQuantity}
                      onChange={e => setForm(f => ({ ...f, minQuantity: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">الوحدة</label>
                    <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">وصف المنتج</label>
                  <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    rows={2} className="w-full px-3 py-2.5 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary resize-none" />
                </div>

                {form.costPrice && form.sellPrice && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <div className="flex justify-between text-sm">
                      <span className="text-emerald-400">هامش الربح المتوقع:</span>
                      <span className="font-bold text-emerald-400">
                        {(Number(form.sellPrice) - Number(form.costPrice)).toFixed(2)} (
                        {Number(form.costPrice) > 0 ? (((Number(form.sellPrice) - Number(form.costPrice)) / Number(form.costPrice)) * 100).toFixed(1) : 0}%)
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={closeModal}
                    className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-medium transition-colors">
                    إلغاء
                  </button>
                  <button type="submit"
                    disabled={createProduct.isPending || updateProduct.isPending}
                    className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/25 disabled:opacity-50">
                    <Save className="w-4 h-4" />
                    {editId ? "حفظ التعديلات" : "إضافة المنتج"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
