import { useState } from "react";
import { useGetLedger } from "@workspace/api-client-react";
import { Calendar, FileText, ArrowUpRight, ArrowDownRight, Printer } from "lucide-react";

export default function Ledger() {
  const { data, isLoading } = useGetLedger();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">دفتر الأستاذ والتقارير</h2>
          <p className="text-muted-foreground text-sm mt-1">مراقبة الحركة المالية والقيود المحاسبية</p>
        </div>
        <button className="bg-white/5 hover:bg-white/10 border border-white/10 text-foreground px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all">
          <Printer className="w-4 h-4" /> طباعة التقرير
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-900/20 border border-emerald-500/20 rounded-2xl p-6">
          <p className="text-emerald-500/80 text-sm font-bold mb-2 flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4" /> إجمالي الإيرادات
          </p>
          <h3 className="text-3xl font-black text-emerald-400">
            {data?.totalRevenue?.toLocaleString() || 0} <span className="text-sm font-normal">ر.س</span>
          </h3>
        </div>
        <div className="bg-gradient-to-br from-rose-500/20 to-rose-900/20 border border-rose-500/20 rounded-2xl p-6">
          <p className="text-rose-500/80 text-sm font-bold mb-2 flex items-center gap-2">
            <ArrowDownRight className="w-4 h-4" /> إجمالي المصروفات
          </p>
          <h3 className="text-3xl font-black text-rose-400">
            {data?.totalExpenses?.toLocaleString() || 0} <span className="text-sm font-normal">ر.س</span>
          </h3>
        </div>
        <div className="bg-gradient-to-br from-blue-500/20 to-blue-900/20 border border-blue-500/20 rounded-2xl p-6">
          <p className="text-blue-500/80 text-sm font-bold mb-2 flex items-center gap-2">
            <FileText className="w-4 h-4" /> صافي الربح
          </p>
          <h3 className="text-3xl font-black text-blue-400">
            {data?.netProfit?.toLocaleString() || 0} <span className="text-sm font-normal">ر.س</span>
          </h3>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          <Calendar className="w-5 h-5 text-muted-foreground" />
          <h3 className="font-bold text-lg">القيود المحاسبية</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right font-mono">
            <thead className="bg-white/5 text-muted-foreground border-b border-white/10">
              <tr>
                <th className="px-6 py-4 font-semibold">التاريخ</th>
                <th className="px-6 py-4 font-semibold">النوع</th>
                <th className="px-6 py-4 font-semibold">البيان</th>
                <th className="px-6 py-4 font-semibold text-emerald-400">مدين (له)</th>
                <th className="px-6 py-4 font-semibold text-rose-400">دائن (عليه)</th>
                <th className="px-6 py-4 font-semibold text-blue-400">الرصيد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {isLoading ? (
                <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">جاري التحميل...</td></tr>
              ) : data?.entries?.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">لا توجد حركات مالية</td></tr>
              ) : (
                data?.entries?.map((entry, i) => (
                  <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-muted-foreground">
                      {new Date(entry.date).toLocaleDateString('ar-SA')}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-white/10 border border-white/10">
                        {entry.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-foreground">{entry.description}</td>
                    <td className="px-6 py-4 text-emerald-400 font-bold">{entry.debit ? `${entry.debit} ر.س` : '-'}</td>
                    <td className="px-6 py-4 text-rose-400 font-bold">{entry.credit ? `${entry.credit} ر.س` : '-'}</td>
                    <td className="px-6 py-4 text-blue-400 font-bold bg-white/[0.02]">{entry.balance} ر.س</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
