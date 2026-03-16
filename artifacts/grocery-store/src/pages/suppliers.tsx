import { useState } from "react";
import { useListSuppliers, useCreateSupplier, useUpdateSupplier, useDeleteSupplier } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Truck, Phone, Mail, Edit2, Trash2, DollarSign, Search, X } from "lucide-react";

interface SupplierForm {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}

const emptyForm: SupplierForm = { name: "", phone: "", email: "", address: "", notes: "" };

export default function Suppliers() {
  const queryClient = useQueryClient();
  const { data: suppliers, isLoading } = useListSuppliers();
  const createMutation = useCreateSupplier();
  const updateMutation = useUpdateSupplier();
  const deleteMutation = useDeleteSupplier();

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<SupplierForm>(emptyForm);
  const [search, setSearch] = useState("");

  const filtered = suppliers?.filter(s =>
    s.name.includes(search) || (s.phone || "").includes(search)
  ) ?? [];

  const openCreate = () => { setForm(emptyForm); setEditId(null); setShowModal(true); };
  const openEdit = (s: any) => {
    setForm({ name: s.name, phone: s.phone || "", email: s.email || "", address: s.address || "", notes: s.notes || "" });
    setEditId(s.id);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = { name: form.name, phone: form.phone || null, email: form.email || null, address: form.address || null, notes: form.notes || null };
    if (editId) {
      await updateMutation.mutateAsync({ id: editId, data });
    } else {
      await createMutation.mutateAsync({ data });
    }
    queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
    setShowModal(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذا المورد؟")) return;
    await deleteMutation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">الموردون</h1>
          <p className="text-muted-foreground mt-1">{suppliers?.length || 0} مورد مسجل</p>
        </div>
        <button data-testid="button-add-supplier" onClick={openCreate} className="flex items-center gap-2 px-5 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-semibold shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5" />
          إضافة مورد
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="ابحث عن مورد..."
          className="w-full pe-10 ps-4 py-3 bg-card/50 border border-white/10 rounded-xl text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
          data-testid="input-search-supplier"
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-white/5 rounded-xl animate-pulse" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Truck className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>لا يوجد موردون مسجلون</p>
        </div>
      ) : (
        <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-muted-foreground">
                <th className="text-right px-6 py-4 font-semibold">الاسم</th>
                <th className="text-right px-6 py-4 font-semibold">الهاتف</th>
                <th className="text-right px-6 py-4 font-semibold">البريد الإلكتروني</th>
                <th className="text-right px-6 py-4 font-semibold">الرصيد</th>
                <th className="text-right px-6 py-4 font-semibold">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((supplier, i) => (
                <tr key={supplier.id} data-testid={`row-supplier-${supplier.id}`} className={`border-b border-white/5 hover:bg-white/5 transition-colors ${i % 2 === 0 ? "" : "bg-white/[0.01]"}`}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center">
                        <Truck className="w-4 h-4 text-orange-400" />
                      </div>
                      <span className="font-semibold">{supplier.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">{supplier.phone || "-"}</td>
                  <td className="px-6 py-4 text-muted-foreground">{supplier.email || "-"}</td>
                  <td className="px-6 py-4">
                    <span className={`font-bold ${supplier.balance > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                      {supplier.balance > 0 ? `${supplier.balance.toFixed(2)} ر.س` : "لا توجد ديون"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button data-testid={`button-edit-supplier-${supplier.id}`} onClick={() => openEdit(supplier)} className="p-2 rounded-lg hover:bg-blue-500/10 text-blue-400 transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button data-testid={`button-delete-supplier-${supplier.id}`} onClick={() => handleDelete(supplier.id)} className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-400 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-white/15 rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-lg font-bold">{editId ? "تعديل مورد" : "إضافة مورد جديد"}</h3>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-white/10 transition-colors"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">اسم المورد *</label>
                <input required value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} placeholder="اسم الشركة أو المورد" className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary/50" data-testid="input-supplier-name" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">الهاتف</label>
                  <input value={form.phone} onChange={e => setForm(p => ({...p, phone: e.target.value}))} placeholder="05xxxxxxxx" className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary/50" />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">البريد الإلكتروني</label>
                  <input value={form.email} onChange={e => setForm(p => ({...p, email: e.target.value}))} placeholder="email@company.com" className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary/50" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">العنوان</label>
                <input value={form.address} onChange={e => setForm(p => ({...p, address: e.target.value}))} placeholder="العنوان التجاري" className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary/50" />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">ملاحظات</label>
                <textarea value={form.notes} onChange={e => setForm(p => ({...p, notes: e.target.value}))} rows={2} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary/50 resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-3 border border-white/15 rounded-xl text-sm font-semibold hover:bg-white/5 transition-colors">إلغاء</button>
                <button type="submit" data-testid="button-submit-supplier" disabled={createMutation.isPending || updateMutation.isPending} className="flex-1 px-4 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors">
                  {createMutation.isPending || updateMutation.isPending ? "جاري الحفظ..." : editId ? "حفظ التعديلات" : "إضافة المورد"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
