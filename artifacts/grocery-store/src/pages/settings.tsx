import { useState, useEffect } from "react";
import { useGetSettings, useUpdateSettings } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Settings as SettingsIcon, Store, Globe, Bell, Moon, Mic, Save } from "lucide-react";

export default function Settings() {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useGetSettings();
  const updateMutation = useUpdateSettings();

  const [form, setForm] = useState({
    storeName: "", storePhone: "", storeAddress: "", currency: "ر.س",
    language: "ar", taxRate: 15, lowStockThreshold: 5, theme: "dark", voiceEnabled: true,
  });

  useEffect(() => {
    if (settings) {
      setForm({
        storeName: settings.storeName,
        storePhone: settings.storePhone || "",
        storeAddress: settings.storeAddress || "",
        currency: settings.currency,
        language: settings.language,
        taxRate: settings.taxRate,
        lowStockThreshold: settings.lowStockThreshold,
        theme: settings.theme,
        voiceEnabled: settings.voiceEnabled,
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateMutation.mutateAsync({
      data: {
        storeName: form.storeName,
        storePhone: form.storePhone || null,
        storeAddress: form.storeAddress || null,
        currency: form.currency,
        language: form.language,
        taxRate: form.taxRate,
        lowStockThreshold: form.lowStockThreshold,
        theme: form.theme,
        voiceEnabled: form.voiceEnabled,
      },
    });
    queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
  };

  if (isLoading) return <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-32 bg-white/5 rounded-2xl animate-pulse" />)}</div>;

  return (
    <div className="max-w-2xl space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold">إعدادات النظام</h1>
        <p className="text-muted-foreground mt-1">تخصيص نظام إدارة المتجر</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Store Info */}
        <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 bg-primary/10 rounded-xl"><Store className="w-5 h-5 text-primary" /></div>
            <h2 className="font-bold text-lg">معلومات المتجر</h2>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">اسم المتجر</label>
            <input data-testid="input-store-name" value={form.storeName} onChange={e => setForm(p => ({...p, storeName: e.target.value}))} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary/50" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">رقم الهاتف</label>
              <input value={form.storePhone} onChange={e => setForm(p => ({...p, storePhone: e.target.value}))} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">العملة</label>
              <input value={form.currency} onChange={e => setForm(p => ({...p, currency: e.target.value}))} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">العنوان</label>
            <textarea value={form.storeAddress} onChange={e => setForm(p => ({...p, storeAddress: e.target.value}))} rows={2} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none resize-none" />
          </div>
        </div>

        {/* Financial Settings */}
        <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl"><Globe className="w-5 h-5 text-emerald-400" /></div>
            <h2 className="font-bold text-lg">الإعدادات المالية</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">نسبة الضريبة (%)</label>
              <input data-testid="input-tax-rate" type="number" min="0" max="100" value={form.taxRate} onChange={e => setForm(p => ({...p, taxRate: Number(e.target.value)}))} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">حد المخزون الأدنى</label>
              <input data-testid="input-low-stock" type="number" min="1" value={form.lowStockThreshold} onChange={e => setForm(p => ({...p, lowStockThreshold: Number(e.target.value)}))} className="w-full px-4 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none" />
            </div>
          </div>
        </div>

        {/* System Settings */}
        <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 bg-purple-500/10 rounded-xl"><SettingsIcon className="w-5 h-5 text-purple-400" /></div>
            <h2 className="font-bold text-lg">إعدادات النظام</h2>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-white/10">
            <div className="flex items-center gap-3">
              <Mic className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="font-medium">المساعد الصوتي</p>
                <p className="text-sm text-muted-foreground">تفعيل التحكم الصوتي بالنظام</p>
              </div>
            </div>
            <button data-testid="toggle-voice" type="button" onClick={() => setForm(p => ({...p, voiceEnabled: !p.voiceEnabled}))} className={`w-12 h-6 rounded-full transition-colors ${form.voiceEnabled ? "bg-primary" : "bg-white/10"} relative`}>
              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${form.voiceEnabled ? "right-1" : "left-1"}`} />
            </button>
          </div>
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <Moon className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="font-medium">الوضع الداكن</p>
                <p className="text-sm text-muted-foreground">الوضع الداكن مفعّل دائماً</p>
              </div>
            </div>
            <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold">مفعّل</span>
          </div>
        </div>

        <button type="submit" data-testid="button-save-settings" disabled={updateMutation.isPending} className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-lg shadow-primary/20">
          <Save className="w-5 h-5" />
          {updateMutation.isPending ? "جاري الحفظ..." : "حفظ الإعدادات"}
        </button>
      </form>
    </div>
  );
}
