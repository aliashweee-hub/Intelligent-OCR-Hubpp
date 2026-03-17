import { useState, useRef, useEffect, useCallback } from "react";
import { useListProducts, useCreateSale, useListCustomers, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useCart } from "@/lib/store";
import { useCurrency, CURRENCIES } from "@/lib/currency";
import { Search, Plus, Minus, Trash2, CreditCard, Banknote, User, Barcode, ShoppingCart, ScanLine, X, CheckCircle, Clock, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import BarcodeScanner from "@/components/BarcodeScanner";

export default function POS() {
  const [searchTerm, setSearchTerm] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "CARD" | "CREDIT">("CASH");
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [invoiceDiscount, setInvoiceDiscount] = useState(0);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [paidAmount, setPaidAmount] = useState<number | string>("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null);
  const [categories, setCategories] = useState<{id: number; name: string}[]>([]);

  const barcodeRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { format, symbol, currency, setCurrency } = useCurrency();

  const { data: products = [] } = useListProducts({ search: searchTerm });
  const { data: customers = [] } = useListCustomers();
  const createSale = useCreateSale({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setLastSale(data);
        setShowReceipt(true);
        clearCart();
        setInvoiceDiscount(0);
        setPaidAmount("");
        setSuccessMsg("تمت عملية البيع بنجاح!");
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    }
  });

  const { items, addItem, removeItem, updateQuantity, clearCart, getSubtotal } = useCart();

  // Fetch categories for filter
  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(setCategories).catch(() => {});
  }, []);

  const subtotal = getSubtotal();
  const total = Math.max(0, subtotal - invoiceDiscount);
  const effectivePaid = paymentMethod === "CASH" ? (paidAmount === "" ? total : Number(paidAmount)) : 
                        paymentMethod === "CARD" ? total : 0;
  const change = paymentMethod === "CASH" && Number(paidAmount) > 0 ? Number(paidAmount) - total : 0;

  const handleBarcodeSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;
    const product = products.find(p => p.barcode === code);
    if (product) {
      addItem(product as any);
      setBarcodeInput("");
    } else {
      fetch(`/api/products/barcode/${code}`)
        .then(r => r.ok ? r.json() : null)
        .then(p => {
          if (p) { addItem(p); setBarcodeInput(""); }
          else { setBarcodeInput(""); }
        });
    }
  };

  const handleCameraBarcode = useCallback((code: string) => {
    setScannerOpen(false);
    fetch(`/api/products/barcode/${code}`)
      .then(r => r.ok ? r.json() : null)
      .then(p => { if (p) addItem(p); });
  }, [addItem]);

  const handleCheckout = () => {
    if (items.length === 0) return;
    if (paymentMethod === "CREDIT" && !selectedCustomerId) {
      alert("يجب اختيار عميل للبيع الآجل");
      return;
    }
    createSale.mutate({
      data: {
        customerId: selectedCustomerId,
        discount: invoiceDiscount,
        paidAmount: effectivePaid,
        paymentMethod,
        items: items.map(i => ({
          productId: i.product.id,
          quantity: i.quantity,
          unitPrice: i.product.sellPrice,
          discount: i.discount,
        }))
      }
    });
  };

  const filteredProducts = products.filter(p => !categoryFilter || p.categoryId === categoryFilter);

  const paymentModes = [
    { id: "CASH", label: "نقد", icon: Banknote, color: "bg-emerald-500 shadow-emerald-500/25" },
    { id: "CARD", label: "شبكة", icon: CreditCard, color: "bg-blue-500 shadow-blue-500/25" },
    { id: "CREDIT", label: "آجل", icon: Clock, color: "bg-amber-500 shadow-amber-500/25" },
  ];

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-4 min-w-0">
      <BarcodeScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={handleCameraBarcode}
        title="مسح باركود المنتج"
      />

      {/* Success toast */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-2 font-bold"
          >
            <CheckCircle className="w-5 h-5" /> {successMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Receipt Modal */}
      <AnimatePresence>
        {showReceipt && lastSale && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="bg-gray-900 rounded-3xl p-6 w-full max-w-sm border border-white/10 shadow-2xl"
            >
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="w-8 h-8 text-emerald-400" />
                </div>
                <h3 className="font-bold text-xl text-white">تمت عملية البيع!</h3>
                <p className="text-muted-foreground text-sm mt-1">رقم الفاتورة: #{lastSale.id}</p>
              </div>
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">الإجمالي</span>
                  <span className="font-bold text-white">{format(lastSale.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">المدفوع</span>
                  <span className="font-bold text-emerald-400">{format(lastSale.paidAmount)}</span>
                </div>
                {lastSale.paidAmount < lastSale.totalAmount && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">المتبقي (دين)</span>
                    <span className="font-bold text-amber-400">{format(lastSale.totalAmount - lastSale.paidAmount)}</span>
                  </div>
                )}
                {change > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">الفكة</span>
                    <span className="font-bold text-blue-400">{format(change)}</span>
                  </div>
                )}
              </div>
              <button
                onClick={() => setShowReceipt(false)}
                className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-colors"
              >
                إغلاق
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LEFT: Cart */}
      <div className="w-[360px] xl:w-[400px] flex-shrink-0 flex flex-col bg-card/50 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
        {/* Cart header */}
        <div className="p-4 bg-white/5 border-b border-white/10 flex justify-between items-center">
          <h2 className="font-bold flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" /> سلة المشتريات
          </h2>
          <div className="flex items-center gap-2">
            <span className="bg-primary/20 text-primary px-2.5 py-0.5 rounded-full text-sm font-bold border border-primary/20">
              {items.length}
            </span>
            {items.length > 0 && (
              <button onClick={() => clearCart()} className="p-1 hover:text-destructive transition-colors">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Customer */}
        <div className="px-4 py-3 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2 bg-background border border-white/10 rounded-xl px-3 py-2">
            <User className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <select
              className="bg-transparent border-none outline-none w-full text-sm text-foreground"
              value={selectedCustomerId || ""}
              onChange={(e) => setSelectedCustomerId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="" className="bg-[#0f1729]">عميل نقدي (افتراضي)</option>
              {customers.map(c => (
                <option key={c.id} value={c.id} className="bg-[#0f1729]">{c.name} {c.balance > 0 ? `(دين: ${c.balance})` : ''}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-40">
              <ShoppingCart className="w-16 h-16 mb-3" />
              <p className="text-sm">السلة فارغة</p>
            </div>
          ) : (
            items.map((item) => (
              <motion.div
                key={item.product.id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex gap-3 p-3 rounded-xl bg-white/5 border border-white/5"
              >
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm truncate">{item.product.name}</h4>
                  <div className="text-primary font-bold text-sm">{format(item.product.sellPrice)}</div>
                  <div className="text-muted-foreground text-xs mt-0.5">
                    الإجمالي: {format(item.product.sellPrice * item.quantity)}
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between gap-2">
                  <div className="flex items-center gap-1 bg-background rounded-lg border border-white/10 p-1">
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                      className="p-1 hover:bg-white/10 rounded-md transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-7 text-center text-sm font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      className="p-1 hover:bg-white/10 rounded-md transition-colors text-primary"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(item.product.id)}
                    className="text-destructive hover:text-destructive/80 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Checkout */}
        <div className="p-4 bg-white/5 border-t border-white/10 space-y-3">
          {/* Discount */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">خصم الفاتورة ({symbol})</span>
            <input
              type="number"
              min={0}
              value={invoiceDiscount}
              onChange={e => setInvoiceDiscount(Math.max(0, Number(e.target.value)))}
              className="w-full px-3 py-1.5 bg-background border border-white/10 rounded-lg text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>المجموع الفرعي</span>
            <span>{format(subtotal)}</span>
          </div>
          {invoiceDiscount > 0 && (
            <div className="flex justify-between text-sm text-rose-400">
              <span>الخصم</span>
              <span>- {format(invoiceDiscount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-lg">
            <span>الإجمالي</span>
            <span className="text-primary">{format(total)}</span>
          </div>

          {/* Payment methods */}
          <div className="grid grid-cols-3 gap-2">
            {paymentModes.map(mode => (
              <button
                key={mode.id}
                onClick={() => setPaymentMethod(mode.id as any)}
                className={`py-2.5 rounded-xl flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${
                  paymentMethod === mode.id
                    ? `${mode.color} text-white shadow-lg`
                    : 'bg-white/5 text-muted-foreground border border-white/10 hover:bg-white/10'
                }`}
              >
                <mode.icon className="w-4 h-4" />
                {mode.label}
              </button>
            ))}
          </div>

          {/* Cash amount */}
          {paymentMethod === "CASH" && (
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">المبلغ المدفوع</span>
                <input
                  type="number"
                  min={0}
                  placeholder={String(total)}
                  value={paidAmount}
                  onChange={e => setPaidAmount(e.target.value)}
                  className="w-full px-3 py-1.5 bg-background border border-white/10 rounded-lg text-sm focus:outline-none focus:border-primary"
                />
              </div>
              {change > 0 && (
                <div className="mt-1.5 text-center text-emerald-400 text-sm font-bold">
                  الفكة: {format(change)}
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleCheckout}
            disabled={items.length === 0 || createSale.isPending}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/40 disabled:opacity-50 transition-all hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2"
          >
            {createSale.isPending ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> جاري المعالجة...</>
            ) : (
              <><CheckCircle className="w-5 h-5" /> إتمام البيع</>
            )}
          </button>
        </div>
      </div>

      {/* RIGHT: Products */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Search + Barcode row */}
        <div className="flex gap-3 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="ابحث عن منتج بالاسم..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-4 pr-12 py-3.5 bg-card/50 backdrop-blur-md border border-white/10 rounded-2xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>

          <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
            <div className="relative">
              <Barcode className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-accent" />
              <input
                ref={barcodeRef}
                type="text"
                placeholder="باركود..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                className="w-36 pl-3 pr-9 py-3.5 bg-accent/10 border border-accent/20 rounded-2xl text-foreground placeholder:text-accent/60 focus:outline-none focus:border-accent text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="px-4 py-3.5 bg-accent/10 hover:bg-accent/20 border border-accent/20 rounded-2xl text-accent transition-colors flex items-center gap-2"
              title="فتح الكاميرا لمسح الباركود"
            >
              <ScanLine className="w-5 h-5" />
            </button>
          </form>

          {/* Currency selector */}
          <div className="relative">
            <select
              value={currency}
              onChange={e => setCurrency(e.target.value as any)}
              className="appearance-none px-4 py-3.5 bg-card/50 border border-white/10 rounded-2xl text-sm font-bold text-foreground focus:outline-none focus:border-primary cursor-pointer pr-8"
            >
              {Object.entries(CURRENCIES).map(([k, v]) => (
                <option key={k} value={k} className="bg-[#0f1729]">{v.symbol} {v.name}</option>
              ))}
            </select>
            <ChevronDown className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Category filter */}
        {categories.length > 0 && (
          <div className="flex gap-2 mb-4 overflow-x-auto pb-1 flex-shrink-0">
            <button
              onClick={() => setCategoryFilter(null)}
              className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${!categoryFilter ? 'bg-primary text-white' : 'bg-white/5 text-muted-foreground hover:bg-white/10 border border-white/10'}`}
            >
              الكل
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setCategoryFilter(categoryFilter === cat.id ? null : cat.id)}
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${categoryFilter === cat.id ? 'bg-primary text-white' : 'bg-white/5 text-muted-foreground hover:bg-white/10 border border-white/10'}`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Products grid */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 pb-4">
            {filteredProducts.map(product => {
              const cartItem = items.find(i => i.product.id === product.id);
              const isOutOfStock = (product.quantity ?? 0) <= 0;
              return (
                <motion.button
                  key={product.id}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => !isOutOfStock && addItem(product as any)}
                  disabled={isOutOfStock}
                  className={`relative bg-card/50 backdrop-blur-md border rounded-2xl p-3 text-right transition-all group flex flex-col h-[110px] ${
                    isOutOfStock
                      ? 'border-white/5 opacity-50 cursor-not-allowed'
                      : cartItem
                        ? 'border-primary/50 bg-primary/5 shadow-lg shadow-primary/10'
                        : 'border-white/10 hover:bg-white/[0.04] hover:border-primary/30'
                  }`}
                >
                  {cartItem && (
                    <span className="absolute top-2 left-2 w-5 h-5 bg-primary text-white rounded-full text-xs font-bold flex items-center justify-center shadow">
                      {cartItem.quantity}
                    </span>
                  )}
                  <div className="font-bold text-sm text-foreground line-clamp-2 mb-auto group-hover:text-primary transition-colors leading-snug">
                    {product.name}
                  </div>
                  <div className="flex items-end justify-between w-full mt-2">
                    <div className="text-base font-black text-emerald-400">
                      {format(product.sellPrice)}
                    </div>
                    <div className={`text-xs px-2 py-0.5 rounded-md ${
                      isOutOfStock ? 'bg-destructive/20 text-destructive' : 'bg-white/5 text-muted-foreground'
                    }`}>
                      {isOutOfStock ? 'نفد' : `${product.quantity}`}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
