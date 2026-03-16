import { useState } from "react";
import { useListCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Tags, Edit2, Trash2, X } from "lucide-react";

export default function Categories() {
  const queryClient = useQueryClient();
  const { data: categories, isLoading } = useListCategories();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const openCreate = () => { setName(""); setDescription(""); setEditId(null); setShowModal(true); };
  const openEdit = (cat: any) => { setName(cat.name); setDescription(cat.description || ""); setEditId(cat.id); setShowModal(true); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = { name, description: description || null };
    if (editId) {
      await updateMutation.mutateAsync({ id: editId, data });
    } else {
      await createMutation.mutateAsync({ data });
    }
    queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
    setShowModal(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("حذف هذه الفئة؟")) return;
    await deleteMutation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
  };

  const COLORS = ["bg-blue-500/10 text-blue-400", "bg-emerald-500/10 text-emerald-400", "bg-purple-500/10 text-purple-400", "bg-amber-500/10 text-amber-400", "bg-rose-500/10 text-rose-400", "bg-cyan-500/10 text-cyan-400"];

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">الفئات</h1>
          <p className="text-muted-foreground mt-1">{categories?.length || 0} فئة مسجلة</p>
        </div>
        <button data-testid="button-add-category" onClick={openCreate} className="flex items-center gap-2 px-5 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-semibold shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5" />
          إضافة فئة
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-32 bg-white/5 rounded-xl animate-pulse" />)}
        </div>
      ) : categories?.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Tags className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>لا توجد فئات مسجلة</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {categories?.map((cat, i) => (
            <div key={cat.id} data-testid={`card-category-${cat.id}`} className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:border-white/20 transition-all group">
              <div className={`w-12 h-12 rounded-xl ${COLORS[i % COLORS.length]} flex items-center justify-center mb-4`}>
                <Tags className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg mb-1">{cat.name}</h3>
              {cat.description && <p className="text-sm text-muted-foreground">{cat.description}</p>}
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
                <button data-testid={`button-edit-category-${cat.id}`} onClick={() => openEdit(cat)} className="flex-1 py-2 text-sm rounded-lg hover:bg-blue-500/10 text-blue-400 transition-colors flex items-center justify-center gap-1">
                  <Edit2 className="w-3 h-3" /> تعديل
                </button>
                <button data-testid={`button-delete-category-${cat.id}`} onClick={() => handleDelete(cat.id)} className="flex-1 py-2 text-sm rounded-lg hover:bg-rose-500/10 text-rose-400 transition-colors flex items-center justify-center gap-1">
                  <Trash2 className="w-3 h-3" /> حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-white/15 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-lg font-bold">{editId ? "تعديل فئة" : "إضافة فئة جديدة"}</h3>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-white/10 transition-colors"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">اسم الفئة *</label>
                <input required value={name} onChange={e => setName(e.target.value)} placeholder="مثال: مواد غذائية" className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary/50" data-testid="input-category-name" />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">الوصف</label>
                <input value={description} onChange={e => setDescription(e.target.value)} placeholder="وصف اختياري" className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary/50" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-3 border border-white/15 rounded-xl text-sm font-semibold hover:bg-white/5 transition-colors">إلغاء</button>
                <button type="submit" data-testid="button-submit-category" className="flex-1 px-4 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors">
                  {editId ? "حفظ" : "إضافة"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
