import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, ShoppingCart, Package, Tags,
  Users, Truck, Receipt, CreditCard, BookOpen,
  Bot, Settings, Bell, Store, AlertTriangle, Mic, X, Send
} from "lucide-react";
import { useGetDashboard } from "@workspace/api-client-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { useCurrency, CURRENCIES, type Currency } from "@/lib/currency";

const NAV_ITEMS = [
  { path: "/", label: "لوحة التحكم", icon: LayoutDashboard },
  { path: "/pos", label: "نقطة البيع (POS)", icon: ShoppingCart },
  { path: "/inventory", label: "المخزون", icon: Package },
  { path: "/low-stock", label: "قائمة النواقص", icon: AlertTriangle, alert: true },
  { path: "/categories", label: "الفئات", icon: Tags },
  { path: "/customers", label: "العملاء", icon: Users },
  { path: "/suppliers", label: "الموردون", icon: Truck },
  { path: "/purchases", label: "المشتريات", icon: Receipt },
  { path: "/expenses", label: "المصروفات", icon: CreditCard },
  { path: "/ledger", label: "التقارير ودفتر الأستاذ", icon: BookOpen },
  { path: "/ai", label: "المساعد الذكي", icon: Bot },
  { path: "/settings", label: "الإعدادات", icon: Settings },
];

// Floating voice command button with full command processing
function FloatingVoiceButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("");
  const recRef = useRef<any>(null);

  const processVoiceCommand = useCallback(async (text: string) => {
    setStatus("جاري التحليل...");
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: `أمر صوتي: ${text}` }),
      });
      const data = await res.json();
      setStatus(data.reply || "تم تنفيذ الأمر");
    } catch {
      setStatus("تعذّر تنفيذ الأمر. حاول مجدداً.");
    }
  }, []);

  const startListening = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setStatus("المتصفح لا يدعم التعرف الصوتي"); return; }
    const rec = new SR();
    rec.lang = "ar-SA";
    rec.continuous = false;
    rec.interimResults = true;
    recRef.current = rec;
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onresult = (e: any) => {
      const t = Array.from(e.results).map((r: any) => r[0].transcript).join("");
      setTranscript(t);
      if (e.results[e.results.length - 1].isFinal) {
        processVoiceCommand(t);
      }
    };
    rec.onerror = () => { setIsListening(false); setStatus("خطأ في الميكروفون"); };
    rec.start();
  }, [processVoiceCommand]);

  const stopListening = useCallback(() => {
    recRef.current?.stop();
    setIsListening(false);
  }, []);

  useEffect(() => { if (!isOpen) { stopListening(); setTranscript(""); setStatus(""); } }, [isOpen, stopListening]);

  return (
    <>
      {/* Floating button */}
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(o => !o)}
        className={`fixed bottom-6 left-6 z-40 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all ${
          isOpen ? 'bg-destructive shadow-destructive/40' : 'bg-primary shadow-primary/40'
        }`}
      >
        {isOpen ? <X className="w-6 h-6 text-white" /> : <Mic className="w-6 h-6 text-white" />}
        {isListening && (
          <span className="absolute inset-0 rounded-full bg-primary/50 animate-ping" />
        )}
      </motion.button>

      {/* Voice panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 left-6 z-40 w-72 bg-gray-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="p-4 border-b border-white/10 bg-primary/10 flex items-center gap-2">
              <Mic className="w-4 h-4 text-primary" />
              <span className="font-bold text-sm text-primary">الأوامر الصوتية</span>
            </div>
            <div className="p-4 space-y-3">
              {/* Transcript display */}
              <div className={`min-h-12 p-3 rounded-xl bg-white/5 border transition-colors ${isListening ? 'border-primary/50 bg-primary/5' : 'border-white/10'}`}>
                {transcript || (isListening ? (
                  <span className="text-primary/60 text-sm flex items-center gap-2">
                    <span className="w-2 h-2 bg-primary rounded-full animate-pulse" /> يستمع...
                  </span>
                ) : (
                  <span className="text-muted-foreground text-sm">اضغط على الميكروفون وتحدث</span>
                ))}
              </div>

              {status && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm leading-relaxed">
                  {status}
                </div>
              )}

              {/* Quick commands */}
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground font-medium">أوامر سريعة:</p>
                {[
                  "ما مبيعات اليوم؟",
                  "المنتجات الأكثر مبيعاً",
                  "من لديه أكبر دين؟",
                  "ما المنتجات الناقصة؟",
                ].map(cmd => (
                  <button key={cmd} onClick={() => { setTranscript(cmd); processVoiceCommand(cmd); }}
                    className="w-full text-right px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm transition-colors flex justify-between items-center group text-muted-foreground hover:text-foreground">
                    {cmd}
                    <Send className="w-3 h-3 opacity-0 group-hover:opacity-100" />
                  </button>
                ))}
              </div>

              <button
                onClick={isListening ? stopListening : startListening}
                className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                  isListening
                    ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/25 animate-pulse'
                    : 'bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/25'
                }`}
              >
                <Mic className="w-4 h-4" />
                {isListening ? "إيقاف التسجيل" : "ابدأ التحدث"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: stats } = useGetDashboard();
  const { currency, setCurrency, symbol } = useCurrency();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:relative z-40 lg:z-auto
        w-64 xl:w-72 h-full flex-shrink-0 border-e border-white/10 bg-card/50 backdrop-blur-xl flex flex-col
        transition-transform duration-300
        ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
      `} style={{ direction: 'rtl' }}>
        <div className="p-5 flex items-center gap-3 border-b border-white/10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
            <Store className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-white/70">
              بقالة سمارت
            </h1>
            <p className="text-xs text-muted-foreground">نظام الإدارة الذكي</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.path;
            const hasAlert = item.alert && stats?.lowStockCount;
            return (
              <Link key={item.path} href={item.path} className="block" onClick={() => setMobileOpen(false)}>
                <div className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200
                  ${isActive
                    ? 'bg-primary/10 text-primary border border-primary/20'
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}
                `}>
                  <item.icon className={`w-4.5 h-4.5 flex-shrink-0 ${isActive ? 'text-primary' : ''} ${hasAlert ? 'text-amber-400' : ''}`} />
                  <span className="font-medium text-sm flex-1">{item.label}</span>
                  {hasAlert && (
                    <span className="w-5 h-5 bg-amber-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                      {stats.lowStockCount}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* AI Mini Widget */}
        <div className="p-3 m-3 rounded-xl bg-gradient-to-br from-primary/20 to-accent/10 border border-primary/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-1.5">
              <Bot className="w-4 h-4 text-primary" />
              <span className="font-bold text-xs text-primary-foreground">المساعد الذكي</span>
            </div>
            <p className="text-xs text-muted-foreground mb-2.5">كيف يمكنني مساعدتك؟</p>
            <Link href="/ai" className="block w-full text-center py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-xs font-semibold transition-colors" onClick={() => setMobileOpen(false)}>
              تحدث الآن
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative z-10 overflow-hidden">
        {/* Topbar */}
        <header className="h-16 flex-shrink-0 border-b border-white/10 bg-card/30 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 gap-4">
          <div className="flex items-center gap-3">
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(o => !o)}
              className="lg:hidden p-2 rounded-xl hover:bg-white/10 transition-colors"
            >
              <Store className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold truncate">
              {NAV_ITEMS.find(i => i.path === location)?.label || "لوحة التحكم"}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {/* Currency Selector */}
            <select
              value={currency}
              onChange={e => setCurrency(e.target.value as Currency)}
              className="hidden sm:block appearance-none px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-foreground focus:outline-none cursor-pointer"
            >
              {Object.entries(CURRENCIES).map(([k, v]) => (
                <option key={k} value={k} className="bg-[#0f1729]">{v.symbol}</option>
              ))}
            </select>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/10">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-muted-foreground font-medium">متصل</span>
            </div>

            <Link href="/low-stock">
              <button className="relative p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors">
                <Bell className="w-4 h-4 text-muted-foreground" />
                {stats?.lowStockCount ? (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-amber-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
                    {stats.lowStockCount}
                  </span>
                ) : null}
              </button>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <motion.div
            key={location}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="h-full"
          >
            {children}
          </motion.div>
        </div>
      </main>

      {/* Floating Voice Button - visible everywhere */}
      <FloatingVoiceButton />
    </div>
  );
}
