import { useGetDashboard, useGetSalesChart, useGetTopProducts } from "@workspace/api-client-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Wallet, TrendingUp, AlertTriangle, Users, Package } from "lucide-react";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboard();
  const { data: chartData, isLoading: chartLoading } = useGetSalesChart();
  const { data: topProducts, isLoading: productsLoading } = useGetTopProducts();

  if (statsLoading || chartLoading || productsLoading) {
    return <div className="animate-pulse space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1,2,3,4].map(i => <div key={i} className="h-32 bg-white/5 rounded-2xl border border-white/10" />)}
      </div>
      <div className="h-[400px] bg-white/5 rounded-2xl border border-white/10" />
    </div>;
  }

  const kpis = [
    { title: "مبيعات اليوم", value: `${stats?.todaySales?.toLocaleString()} ر.س`, icon: Wallet, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "أرباح الشهر", value: `${stats?.monthlyProfit?.toLocaleString()} ر.س`, icon: TrendingUp, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { title: "نواقص المخزون", value: `${stats?.lowStockCount} منتج`, icon: AlertTriangle, color: "text-amber-500", bg: "bg-amber-500/10" },
    { title: "ديون مستحقة", value: `${stats?.pendingReceivables?.toLocaleString()} ر.س`, icon: Users, color: "text-rose-500", bg: "bg-rose-500/10" },
  ];

  return (
    <div className="space-y-8 pb-8">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((kpi, i) => (
          <div key={i} className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:bg-white/[0.02] transition-colors group">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">{kpi.title}</p>
                <h3 className="text-2xl font-bold text-foreground">{kpi.value}</h3>
              </div>
              <div className={`p-3 rounded-xl ${kpi.bg} ${kpi.color} group-hover:scale-110 transition-transform`}>
                <kpi.icon className="w-6 h-6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold">المبيعات والأرباح (آخر 30 يوم)</h3>
          </div>
          <div className="h-[350px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="sales" name="المبيعات" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                <Area type="monotone" dataKey="profit" name="الأرباح" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorProfit)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold">المنتجات الأكثر مبيعاً</h3>
            <Package className="w-5 h-5 text-muted-foreground" />
          </div>
          
          <div className="flex-1 space-y-4">
            {topProducts?.map((product, i) => (
              <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-white/5 transition-colors border border-transparent hover:border-white/5">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center font-bold text-primary border border-primary/20">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{product.productName}</p>
                  <p className="text-xs text-muted-foreground mt-1">{product.totalQuantity} وحدة مباعة</p>
                </div>
                <div className="text-left">
                  <p className="font-bold text-emerald-400">{product.totalRevenue.toLocaleString()}</p>
                  <p className="text-[10px] text-muted-foreground">ر.س</p>
                </div>
              </div>
            ))}
            {(!topProducts || topProducts.length === 0) && (
               <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm">
                 لا توجد بيانات متاحة
               </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
