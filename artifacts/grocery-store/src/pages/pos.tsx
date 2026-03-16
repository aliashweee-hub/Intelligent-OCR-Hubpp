import { useState, useRef, useEffect } from "react";
import { useListProducts, useCreateSale, useListCustomers, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useCart } from "@/lib/store";
import { Search, Plus, Minus, Trash2, CreditCard, Banknote, User, Barcode, ShoppingCart } from "lucide-react";

export default function POS() {
  const [searchTerm, setSearchTerm] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  
  const barcodeRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  
  const { data: products = [] } = useListProducts({ search: searchTerm });
  const { data: customers = [] } = useListCustomers();
  const createSale = useCreateSale({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        clearCart();
        alert("تمت عملية البيع بنجاح!");
      }
    }
  });

  const { items, addItem, removeItem, updateQuantity, clearCart, getSubtotal, getTotal } = useCart();

  // Handle Barcode Scan
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput) return;
    
    // In a real app, we might use useGetProductByBarcode here.
    // For simplicity, we search the loaded products list
    const product = products.find(p => p.barcode === barcodeInput);
    if (product) {
      addItem(product);
      setBarcodeInput("");
    } else {
      alert("المنتج غير موجود!");
    }
  };

  const handleCheckout = () => {
    if (items.length === 0) return;
    
    createSale.mutate({
      data: {
        customerId: selectedCustomerId,
        paidAmount: getTotal(),
        paymentMethod,
        items: items.map(i => ({
          productId: i.product.id,
          quantity: i.quantity,
          unitPrice: i.product.sellPrice,
          discount: i.discount
        }))
      }
    });
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-6">
      {/* Left Column: Cart & Checkout (Receipt) */}
      <div className="w-[400px] flex flex-col bg-card/50 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
        <div className="p-5 bg-white/5 border-b border-white/10 flex justify-between items-center">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" /> سلة المشتريات
          </h2>
          <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-bold border border-primary/20">
            {items.length} منتج
          </span>
        </div>
        
        {/* Customer Select */}
        <div className="p-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3 bg-background border border-white/10 rounded-xl px-3 py-2">
            <User className="w-4 h-4 text-muted-foreground" />
            <select 
              className="bg-transparent border-none outline-none w-full text-sm text-foreground focus:ring-0"
              value={selectedCustomerId || ""}
              onChange={(e) => setSelectedCustomerId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="" className="bg-background">عميل نقدي (افتراضي)</option>
              {customers.map(c => (
                <option key={c.id} value={c.id} className="bg-background">{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
              <ShoppingCart className="w-16 h-16 mb-4" />
              <p>السلة فارغة</p>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.product.id} className="flex gap-4 p-3 rounded-xl bg-white/5 border border-white/5">
                <div className="flex-1">
                  <h4 className="font-bold text-sm truncate">{item.product.name}</h4>
                  <div className="text-primary font-bold text-sm mt-1">{item.product.sellPrice} ر.س</div>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <div className="flex items-center gap-2 bg-background rounded-lg border border-white/10 p-1">
                    <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="p-1 hover:bg-white/10 rounded-md">
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="p-1 hover:bg-white/10 rounded-md text-primary">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <button onClick={() => removeItem(item.product.id)} className="text-xs text-destructive hover:underline mt-2 flex items-center gap-1">
                    <Trash2 className="w-3 h-3" /> حذف
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Checkout Section */}
        <div className="p-5 bg-white/5 border-t border-white/10 space-y-4">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>المجموع الفرعي:</span>
            <span>{getSubtotal().toLocaleString()} ر.س</span>
          </div>
          <div className="flex justify-between font-bold text-xl text-foreground">
            <span>الإجمالي:</span>
            <span className="text-primary">{getTotal().toLocaleString()} ر.س</span>
          </div>
          
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button 
              onClick={() => setPaymentMethod("CASH")}
              className={`py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                paymentMethod === "CASH" 
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 border-none' 
                : 'bg-white/5 text-muted-foreground border border-white/10 hover:bg-white/10'
              }`}
            >
              <Banknote className="w-4 h-4" /> كاش
            </button>
            <button 
              onClick={() => setPaymentMethod("CARD")}
              className={`py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                paymentMethod === "CARD" 
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/25 border-none' 
                : 'bg-white/5 text-muted-foreground border border-white/10 hover:bg-white/10'
              }`}
            >
              <CreditCard className="w-4 h-4" /> شبكة
            </button>
          </div>

          <button 
            onClick={handleCheckout}
            disabled={items.length === 0 || createSale.isPending}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold text-lg shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/40 disabled:opacity-50 transition-all hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2"
          >
            {createSale.isPending ? "جاري المعالجة..." : "إتمام الدفع"}
          </button>
        </div>
      </div>

      {/* Right Column: Products & Search */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="ابحث عن منتج..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-4 pr-12 py-4 bg-card/50 backdrop-blur-md border border-white/10 rounded-2xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          
          <form onSubmit={handleBarcodeSubmit} className="relative w-64">
            <Barcode className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-accent" />
            <input 
              ref={barcodeRef}
              type="text" 
              placeholder="مسح الباركود..." 
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="w-full pl-4 pr-12 py-4 bg-accent/10 border border-accent/20 rounded-2xl text-foreground placeholder:text-accent/60 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
            />
          </form>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 pb-4">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {products.map(product => (
              <button 
                key={product.id}
                onClick={() => addItem(product)}
                className="bg-card/50 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-right hover:bg-white/[0.04] hover:border-primary/50 transition-all group flex flex-col h-32"
              >
                <div className="font-bold text-sm text-foreground line-clamp-2 mb-auto group-hover:text-primary transition-colors">
                  {product.name}
                </div>
                <div className="flex items-end justify-between w-full mt-2">
                  <div className="text-lg font-black text-emerald-400">
                    {product.sellPrice} <span className="text-[10px] text-emerald-400/70 font-normal">ر.س</span>
                  </div>
                  <div className="text-xs text-muted-foreground bg-white/5 px-2 py-1 rounded-md">
                    المخزون: {product.quantity}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
