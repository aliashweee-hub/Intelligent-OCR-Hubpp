import { useState } from "react";
import { useListExpenses, useCreateExpense, useDeleteExpense } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, CreditCard, X, Trash2 } from "lucide-react";

const EXPENSE_CATEGORIES = ["إيجار", "كهرباء", "ماء", "رواتب", "تسويق", "نقل", "صيانة", "عام"];

export default function Expenses() {
  const queryClient = useQueryClient();
  const { data: expenses, isLoading } = useListExpenses({});
  const createMutation = useCreateExpense();
  const deleteMutation = useDeleteExpense();

  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState("عام");
  const [notes, setNotes] = useState("");

  const total = expenses?.reduce((s, e) => s + e.amount, 0) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createMutation.mutateAsync({ data: { title, amount, category, notes: notes || null } });
    queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
    setShowModal(false);
    setTitle(""); setAmount(0); setCategory("عام"); setNotes("");
  };

  const handleDelete = async (id: number) => {
    if (!confirm("حذف هذا المصروف؟")) return;
    await deleteMutation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">المصروفات</h1>
          <p className="text-muted-foreground mt-1">إجمالي المصروفات: <span className="text-rose-400 font-bold">{total.toFixed(2)} ر.س</span></p>
        </div>
        <button data-testid="button-add-expense" onClick={() => setShowModal(true)} className="flex items-center gap-2 px-5 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-semibold shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5" />
          إضافة مصروف
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />)}</div>
      ) : expenses?.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <CreditCard className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>لا توجد مصروفات مسجلة</p>
        </div>
      ) : (
        <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-muted-foreground">
                <th className="text-right px-6 py-4">التاريخ</th>
                <th className="text-right px-6 py-4">البيان</th>
                <th className="text-right px-6 py-4">الفئة</th>
                <th className="text-right px-6 py-4">المبلغ</th>
                <th className="text-right px-6 py-4">الإجراء</th>
              </tr>
            </thead>
            <tbody>
              {expenses?.map(exp => (
                <tr key={exp.id} data-testid={`row-expense-${exp.id}`} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 text-muted-foreground">{new Date(exp.createdAt).toLocaleDateString("ar-SA")}</td>
                  <td className="px-6 py-4 font-medium">{exp.title}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400">{exp.category}</span>
                  </td>
                  <td className="px-6 py-4 font-bold text-rose-400">{exp.amount.toFixed(2)} ر.س</td>
                  <td className="px-6 py-4">
                    <button data-testid={`button-delete-expense-${exp.id}`} onClick={() => handleDelete(exp.id)} className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-400 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-white/15 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-lg font-bold">إضافة مصروف</h3>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-white/10"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">البيان *</label>
                <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="وصف المصروف" className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary/50" data-testid="input-expense-title" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">المبلغ *</label>
                  <input required type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(Number(e.target.value))} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none" data-testid="input-expense-amount" />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">الفئة</label>
                  <select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none">
                    {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">ملاحظات</label>
                <input value={notes} onChange={e => setNotes(e.target.value)} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-3 border border-white/15 rounded-xl text-sm font-semibold hover:bg-white/5 transition-colors">إلغاء</button>
                <button type="submit" data-testid="button-submit-expense" disabled={createMutation.isPending} className="flex-1 px-4 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors">
                  {createMutation.isPending ? "جاري الحفظ..." : "إضافة"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
