import { useState } from "react";
import {
  useListCustomers, useCreateCustomer, useAddCustomerPayment, getListCustomersQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Users, Plus, Search, DollarSign, X, Save, History, TrendingDown, TrendingUp, Phone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCurrency } from "@/lib/currency";

type Tab = "all" | "debtors";

export default function Customers() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [showModal, setShowModal] = useState(false);
  const [showHistoryId, setShowHistoryId] = useState<number | null>(null);
  const [showPaymentId, setShowPaymentId] = useState<number | null>(null);
  const [showDebtId, setShowDebtId] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [histLoading, setHistLoading] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: "", phone: "", email: "", address: "", notes: "" });
  const [paymentForm, setPaymentForm] = useState({ amount: "", description: "" });
  const [debtForm, setDebtForm] = useState({ amount: "", description: "" });

  const { data: customers = [], isLoading } = useListCustomers();
  const queryClient = useQueryClient();
  const { format } = useCurrency();

  const createCustomer = useCreateCustomer({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
        setShowModal(false);
        setNewCustomer({ name: "", phone: "", email: "", address: "", notes: "" });
      }
    }
  });

  const addPayment = useAddCustomerPayment({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
        setShowPaymentId(null);
        setPaymentForm({ amount: "", description: "" });
        if (showHistoryId) loadTransactions(showHistoryId);
      }
    }
  });

  const loadTransactions = async (id: number) => {
    setHistLoading(true);
    setShowHistoryId(id);
    try {
      const res = await fetch(`/api/customers/${id}/transactions`);
      const data = await res.json();
      setTransactions(data);
    } catch { setTransactions([]); }
    finally { setHistLoading(false); }
  };

  const addDebt = async () => {
    if (!debtForm.amount || !showDebtId) return;
    await fetch(`/api/customers/${showDebtId}/debts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(debtForm.amount), description: debtForm.description }),
    });
    queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
    if (showHistoryId === showDebtId) loadTransactions(showDebtId);
    setShowDebtId(null);
    setDebtForm({ amount: "", description: "" });
  };

  const filtered = customers.filter(c => {
    const matchSearch = c.name.includes(search) || c.phone?.includes(search) || "";
    const matchTab = tab === "all" ? true : c.balance > 0;
    return matchSearch && matchTab;
  });

  const totalDebt = customers.reduce((s, c) => s + (c.balance > 0 ? c.balance : 0), 0);

  const historyCustomer = customers.find(c => c.id === showHistoryId);
  const paymentCustomer = customers.find(c => c.id === showPaymentId);
  const debtCustomer = customers.find(c => c.id === showDebtId);

  return (
    <div className="space-y-6">
      {/* History Modal */}
      <AnimatePresence>
        {showHistoryId && historyCustomer && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={(e) => e.target === e.currentTarget && setShowHistoryId(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-[#0f1729] border border-white/10 rounded-3xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl">
              <div className="p-5 border-b border-white/10 flex items-center justify-between flex-shrink-0">
                <div>
                  <h3 className="font-bold text-lg">{historyCustomer.name}</h3>
                  <p className="text-sm text-muted-foreground">كشف الحساب الكامل</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => { setShowDebtId(historyCustomer.id); }}
                    className="px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-xl text-sm font-bold flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> دين
                  </button>
                  <button
                    onClick={() => { setShowPaymentId(historyCustomer.id); }}
                    className="px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-xl text-sm font-bold flex items-center gap-2"
                  >
                    <DollarSign className="w-4 h-4" /> سداد
                  </button>
                  <button onClick={() => setShowHistoryId(null)} className="p-2 hover:bg-white/10 rounded-xl">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Balance summary */}
              <div className={`mx-5 mt-4 p-4 rounded-2xl flex items-center justify-between ${
                historyCustomer.balance > 0 ? 'bg-rose-500/10 border border-rose-500/20' : 'bg-emerald-500/10 border border-emerald-500/20'
              }`}>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">الرصيد الحالي</p>
                  <p className={`text-2xl font-black ${historyCustomer.balance > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {format(Math.abs(historyCustomer.balance))}
                  </p>
                </div>
                <div className={`text-sm font-bold px-3 py-1.5 rounded-xl ${
                  historyCustomer.balance > 0 ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                }`}>
                  {historyCustomer.balance > 0 ? 'مدين' : historyCustomer.balance < 0 ? 'دائن' : 'مسوّى'}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 mt-3">
                {histLoading ? (
                  Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />)
                ) : transactions.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <History className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    لا توجد معاملات مسجّلة
                  </div>
                ) : (
                  transactions.map((tx, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 bg-white/[0.03] border border-white/5 rounded-xl">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                        tx.type === 'payment' ? 'bg-emerald-500/20 text-emerald-400' :
                        tx.type === 'debt' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {tx.type === 'payment' ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{tx.description || (tx.type === 'payment' ? 'تسديد' : 'دين')}</p>
                        <p className="text-xs text-muted-foreground">{new Date(tx.createdAt).toLocaleString('ar-SA')}</p>
                      </div>
                      <div className="text-left flex-shrink-0">
                        <div className={`font-bold text-sm ${tx.type === 'payment' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {tx.type === 'payment' ? '-' : '+'}{format(tx.amount)}
                        </div>
                        <div className="text-xs text-muted-foreground">رصيد: {format(tx.balanceAfter)}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Payment Modal */}
      <AnimatePresence>
        {showPaymentId && paymentCustomer && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={(e) => e.target === e.currentTarget && setShowPaymentId(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }}
              className="bg-[#0f1729] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
              <h3 className="font-bold text-lg mb-1">تسجيل سداد</h3>
              <p className="text-muted-foreground text-sm mb-4">{paymentCustomer.name} · الدين الحالي: {format(paymentCustomer.balance)}</p>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">المبلغ المدفوع</label>
                  <input type="number" min="0" value={paymentForm.amount}
                    onChange={e => setPaymentForm(f => ({ ...f, amount: e.target.value }))}
                    className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">ملاحظة</label>
                  <input value={paymentForm.description} onChange={e => setPaymentForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="اختياري"
                    className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setShowPaymentId(null)}
                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-medium transition-colors">
                    إلغاء
                  </button>
                  <button
                    onClick={() => addPayment.mutate({ id: showPaymentId!, data: { amount: Number(paymentForm.amount), description: paymentForm.description } as any })}
                    disabled={!paymentForm.amount || addPayment.isPending}
                    className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold disabled:opacity-50 flex items-center justify-center gap-2">
                    <DollarSign className="w-4 h-4" /> تسجيل السداد
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Debt Modal */}
      <AnimatePresence>
        {showDebtId && debtCustomer && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={(e) => e.target === e.currentTarget && setShowDebtId(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }}
              className="bg-[#0f1729] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
              <h3 className="font-bold text-lg mb-1">إضافة دين يدوي</h3>
              <p className="text-muted-foreground text-sm mb-4">{debtCustomer.name}</p>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">المبلغ</label>
                  <input type="number" min="0" value={debtForm.amount}
                    onChange={e => setDebtForm(f => ({ ...f, amount: e.target.value }))}
                    className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">سبب الدين / البيان</label>
                  <textarea value={debtForm.description} onChange={e => setDebtForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="مثال: بسكويت + عصير"
                    rows={2}
                    className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary resize-none" />
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setShowDebtId(null)}
                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-medium transition-colors">
                    إلغاء
                  </button>
                  <button onClick={addDebt} disabled={!debtForm.amount}
                    className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-bold disabled:opacity-50 flex items-center justify-center gap-2">
                    <Plus className="w-4 h-4" /> إضافة الدين
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Customer Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }}
              className="bg-[#0f1729] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-lg">إضافة عميل جديد</h3>
                <button onClick={() => setShowModal(false)} className="p-2 hover:bg-white/10 rounded-xl"><X className="w-5 h-5" /></button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">الاسم *</label>
                  <input value={newCustomer.name} onChange={e => setNewCustomer(f => ({ ...f, name: e.target.value }))}
                    className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">رقم الهاتف</label>
                  <input value={newCustomer.phone} onChange={e => setNewCustomer(f => ({ ...f, phone: e.target.value }))}
                    className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">العنوان</label>
                  <input value={newCustomer.address} onChange={e => setNewCustomer(f => ({ ...f, address: e.target.value }))}
                    className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">ملاحظات</label>
                  <textarea value={newCustomer.notes} onChange={e => setNewCustomer(f => ({ ...f, notes: e.target.value }))}
                    rows={2} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary resize-none" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => setShowModal(false)}
                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-medium transition-colors">
                    إلغاء
                  </button>
                  <button
                    onClick={() => createCustomer.mutate({ data: newCustomer as any })}
                    disabled={!newCustomer.name || createCustomer.isPending}
                    className="flex-1 py-3 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold disabled:opacity-50 flex items-center justify-center gap-2">
                    <Save className="w-4 h-4" /> إضافة العميل
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2"><Users className="text-primary w-6 h-6" /> إدارة العملاء</h2>
          <p className="text-muted-foreground text-sm mt-1">سجل العملاء وكشوف الحسابات</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5">
          <Plus className="w-5 h-5" /> عميل جديد
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card/50 border border-white/10 rounded-2xl p-4">
          <p className="text-xs text-muted-foreground mb-1">إجمالي العملاء</p>
          <p className="text-2xl font-black text-foreground">{customers.length}</p>
        </div>
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4">
          <p className="text-xs text-rose-400/80 mb-1">إجمالي الديون</p>
          <p className="text-2xl font-black text-rose-400">{format(totalDebt)}</p>
        </div>
        <div className="bg-card/50 border border-white/10 rounded-2xl p-4">
          <p className="text-xs text-muted-foreground mb-1">عملاء مديونون</p>
          <p className="text-2xl font-black text-amber-400">{customers.filter(c => c.balance > 0).length}</p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex bg-white/5 border border-white/10 rounded-xl p-1 gap-1">
          {[{ id: "all", label: "الكل" }, { id: "debtors", label: "المديونون فقط" }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as Tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.id ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-48">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input type="text" placeholder="ابحث بالاسم أو الهاتف..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-4 pr-10 py-2.5 bg-card/50 border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary" />
        </div>
      </div>

      {/* Customers grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-40 bg-white/5 rounded-2xl animate-pulse" />)
        ) : filtered.length === 0 ? (
          <div className="col-span-full py-16 text-center text-muted-foreground bg-white/5 border border-white/10 rounded-2xl">لا يوجد عملاء</div>
        ) : (
          filtered.map((customer) => (
            <motion.div
              key={customer.id}
              layout
              className="bg-card/50 border border-white/10 rounded-2xl p-5 hover:border-primary/30 transition-all group cursor-pointer"
              onClick={() => loadTransactions(customer.id)}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center text-white font-bold text-lg border border-primary/20">
                    {customer.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground group-hover:text-primary transition-colors">{customer.name}</h3>
                    {customer.phone && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                        <Phone className="w-3 h-3" /> {customer.phone}
                      </div>
                    )}
                  </div>
                </div>
                <History className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100" />
              </div>

              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    {customer.balance > 0 ? 'الدين المستحق' : customer.balance < 0 ? 'رصيد دائن' : 'بلا ديون'}
                  </p>
                  <p className={`font-bold text-xl ${
                    customer.balance > 0 ? 'text-rose-400' : customer.balance < 0 ? 'text-emerald-400' : 'text-muted-foreground'
                  }`}>
                    {customer.balance !== 0 ? format(Math.abs(customer.balance)) : 'صفر'}
                  </p>
                </div>

                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => setShowDebtId(customer.id)}
                    className="p-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 transition-colors"
                    title="إضافة دين"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  {customer.balance > 0 && (
                    <button
                      onClick={() => setShowPaymentId(customer.id)}
                      className="px-3 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-xs font-bold flex items-center gap-1 transition-colors"
                    >
                      <DollarSign className="w-3.5 h-3.5" /> سداد
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
