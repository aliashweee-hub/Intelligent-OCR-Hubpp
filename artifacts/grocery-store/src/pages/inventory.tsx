import { useState } from "react";
import { useListProducts, useCreateProduct, useDeleteProduct, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Edit, Trash2, Package } from "lucide-react";

export default function Inventory() {
  const [search, setSearch] = useState("");
  const { data: products = [], isLoading } = useListProducts({ search });
  const queryClient = useQueryClient();

  const deleteProduct = useDeleteProduct({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }) }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">إدارة المخزون</h2>
          <p className="text-muted-foreground text-sm mt-1">عرض وتعديل المنتجات والكميات</p>
        </div>
        <button className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5">
          <Plus className="w-5 h-5" /> منتج جديد
        </button>
      </div>

      <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
        <div className="flex gap-4 mb-6">
          <div className="relative w-96">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="ابحث باسم المنتج أو الباركود..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-4 pr-12 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-white/5 text-muted-foreground border-b border-white/10">
              <tr>
                <th className="px-4 py-4 font-semibold rounded-tr-xl">المنتج</th>
                <th className="px-4 py-4 font-semibold">الباركود</th>
                <th className="px-4 py-4 font-semibold">التكلفة</th>
                <th className="px-4 py-4 font-semibold">سعر البيع</th>
                <th className="px-4 py-4 font-semibold">الكمية</th>
                <th className="px-4 py-4 font-semibold rounded-tl-xl text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">جاري التحميل...</td></tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    <Package className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    لا توجد منتجات مطابقة
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-4 font-medium text-foreground">
                      {product.name}
                      {product.quantity <= product.minQuantity && (
                        <span className="mx-2 text-[10px] bg-destructive/20 text-destructive px-2 py-0.5 rounded-full border border-destructive/30">
                          مخزون منخفض
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-muted-foreground font-mono">{product.barcode || '-'}</td>
                    <td className="px-4 py-4 text-rose-400 font-medium">{product.costPrice} ر.س</td>
                    <td className="px-4 py-4 text-emerald-400 font-medium">{product.sellPrice} ر.س</td>
                    <td className="px-4 py-4">
                      <span className={`font-bold px-3 py-1 rounded-lg border ${product.quantity > product.minQuantity ? 'bg-white/5 border-white/10' : 'bg-destructive/10 border-destructive/20 text-destructive'}`}>
                        {product.quantity}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-primary transition-colors border border-white/5">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => {
                            if(confirm("هل أنت متأكد من حذف هذا المنتج؟")) {
                              deleteProduct.mutate({ id: product.id });
                            }
                          }}
                          className="p-2 rounded-lg bg-white/5 hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors border border-white/5"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
