import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { 
  LayoutDashboard, ShoppingCart, Package, Tags, 
  Users, Truck, Receipt, CreditCard, BookOpen, 
  Bot, Settings, Bell, Store
} from "lucide-react";
import { useGetDashboard } from "@workspace/api-client-react";

const NAV_ITEMS = [
  { path: "/", label: "لوحة التحكم", icon: LayoutDashboard },
  { path: "/pos", label: "نقطة البيع (POS)", icon: ShoppingCart },
  { path: "/inventory", label: "المخزون", icon: Package },
  { path: "/categories", label: "الفئات", icon: Tags },
  { path: "/customers", label: "العملاء", icon: Users },
  { path: "/suppliers", label: "الموردون", icon: Truck },
  { path: "/purchases", label: "المشتريات", icon: Receipt },
  { path: "/expenses", label: "المصروفات", icon: CreditCard },
  { path: "/ledger", label: "التقارير ودفتر الأستاذ", icon: BookOpen },
  { path: "/ai", label: "المساعد الذكي", icon: Bot },
  { path: "/settings", label: "الإعدادات", icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: stats } = useGetDashboard();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-72 flex-shrink-0 border-e border-white/10 bg-card/50 backdrop-blur-xl flex flex-col relative z-20">
        <div className="p-6 flex items-center gap-3 border-b border-white/10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
            <Store className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-white/70">
              بقالة سمارت
            </h1>
            <p className="text-xs text-muted-foreground">نظام الإدارة الذكي</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.path;
            return (
              <Link key={item.path} href={item.path} className="block">
                <div className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300
                  ${isActive 
                    ? 'bg-primary/10 text-primary border border-primary/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}
                `}>
                  <item.icon className={`w-5 h-5 ${isActive ? 'drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]' : ''}`} />
                  <span className="font-medium">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* AI Mini Widget in Sidebar */}
        <div className="p-4 m-4 rounded-xl bg-gradient-to-br from-primary/20 to-accent/10 border border-primary/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <Bot className="w-4 h-4 text-primary" />
              <span className="font-bold text-sm text-primary-foreground">مساعد الذكاء الاصطناعي</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">كيف يمكنني مساعدتك في إدارة المتجر اليوم؟</p>
            <Link href="/ai" className="block w-full text-center py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-xs font-semibold transition-colors">
              تحدث الآن
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Topbar */}
        <header className="h-20 flex-shrink-0 border-b border-white/10 bg-card/30 backdrop-blur-md flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold">
              {NAV_ITEMS.find(i => i.path === location)?.label || "لوحة التحكم"}
            </h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full border border-white/10">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm text-muted-foreground font-medium">النظام متصل</span>
            </div>
            
            <button className="relative p-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors">
              <Bell className="w-5 h-5 text-muted-foreground" />
              {stats?.lowStockCount ? (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-destructive rounded-full border-2 border-background" />
              ) : null}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-8">
          <motion.div
            key={location}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="h-full"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
