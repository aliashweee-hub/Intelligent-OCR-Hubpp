import { useListProducts, getListProductsQueryKey } from "@workspace/api-client-react";
import { AlertTriangle, Package, ShoppingCart, TrendingDown } from "lucide-react";
import { useCurrency } from "@/lib/currency";
import { motion } from "framer-motion";
import { Link } from "wouter";

export default function LowStock() {
  const { data: products = [], isLoading } = useListProducts({ lowStock: "true" } as any);
  const { format } = useCurrency();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <AlertTriangle className="text-amber-400 w-6 h-6" /> قائمة النواقص
          </h2>
          <p className="text-muted-foreground text-sm mt-1">المنتجات التي وصلت إلى حد التنبيه الأدنى</p>
        </div>
        <Link href="/purchases">
          <button className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5">
            <ShoppingCart className="w-5 h-5" /> طلب مشتريات
          </button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-5 text-center">
          <TrendingDown className="w-8 h-8 text-amber-400 mx-auto mb-2" />
          <p className="text-3xl font-black text-amber-400">{products.length}</p>
          <p className="text-xs text-amber-400/70 mt-1">منتج بمخزون منخفض</p>
        </div>
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-5 text-center">
          <Package className="w-8 h-8 text-rose-400 mx-auto mb-2" />
          <p className="text-3xl font-black text-rose-400">
            {products.filter(p => p.quantity === 0).length}
          </p>
          <p className="text-xs text-rose-400/70 mt-1">منتج نفد تماماً</p>
        </div>
        <div className="bg-card/50 border border-white/10 rounded-2xl p-5 text-center">
          <AlertTriangle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-3xl font-black text-foreground">
            {products.filter(p => p.quantity > 0 && p.quantity <= p.minQuantity).length}
          </p>
          <p className="text-xs text-muted-foreground mt-1">منتج في خطر</p>
        </div>
      </div>

      {/* Products list */}
      <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/10 bg-amber-500/5">
          <h3 className="font-bold flex items-center gap-2 text-amber-400">
            <AlertTriangle className="w-4 h-4" /> المنتجات تحتاج إعادة طلب
          </h3>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-20 text-center text-muted-foreground">
            <Package className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p className="font-medium">مخزونك بخير!</p>
            <p className="text-sm mt-1 opacity-70">لا توجد منتجات بمخزون منخفض حالياً</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {products.map((product, i) => {
              const pct = product.minQuantity > 0 ? (product.quantity / product.minQuantity) * 100 : 0;
              const isEmpty = product.quantity === 0;
              return (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="p-4 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      isEmpty ? 'bg-rose-500/20 border border-rose-500/30' : 'bg-amber-500/20 border border-amber-500/30'
                    }`}>
                      <Package className={`w-5 h-5 ${isEmpty ? 'text-rose-400' : 'text-amber-400'}`} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-bold text-foreground truncate">{product.name}</h4>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                          isEmpty ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          {isEmpty ? 'نفد' : 'منخفض'}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mb-2">
                        <span>المتاح: <strong className={isEmpty ? 'text-rose-400' : 'text-amber-400'}>{product.quantity}</strong></span>
                        <span>الحد الأدنى: {product.minQuantity}</span>
                        {product.categoryName && <span>{product.categoryName}</span>}
                      </div>
                      {/* Progress bar */}
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${isEmpty ? 'bg-rose-500' : 'bg-amber-500'}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div className="text-sm font-bold text-emerald-400">{format(product.sellPrice)}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        تحتاج: {Math.max(0, product.minQuantity - product.quantity + 5)} {product.unit}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
