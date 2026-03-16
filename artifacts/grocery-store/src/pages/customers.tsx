import { useState } from "react";
import { useListCustomers, useCreateCustomer, useAddCustomerPayment, getListCustomersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Users, Plus, Search, DollarSign } from "lucide-react";

export default function Customers() {
  const [search, setSearch] = useState("");
  const { data: customers = [], isLoading } = useListCustomers();
  const queryClient = useQueryClient();

  const addPayment = useAddCustomerPayment({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() }) }
  });

  const filtered = customers.filter(c => c.name.includes(search) || c.phone?.includes(search));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="text-primary w-6 h-6" /> إدارة العملاء
          </h2>
          <p className="text-muted-foreground text-sm mt-1">سجل العملاء وحسابات الديون (الآجل)</p>
        </div>
        <button className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5">
          <Plus className="w-5 h-5" /> عميل جديد
        </button>
      </div>

      <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
        <div className="flex gap-4 mb-6">
          <div className="relative w-96">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="ابحث بالاسم أو رقم الهاتف..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-4 pr-12 py-3 bg-background border border-white/10 rounded-xl text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
             <div className="col-span-full py-12 text-center text-muted-foreground">جاري التحميل...</div>
          ) : filtered.length === 0 ? (
             <div className="col-span-full py-12 text-center text-muted-foreground bg-white/5 border border-white/10 rounded-2xl">لا يوجد عملاء</div>
          ) : (
            filtered.map((customer) => (
              <div key={customer.id} className="bg-white/[0.02] border border-white/10 p-5 rounded-2xl hover:border-primary/30 transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg text-foreground">{customer.name}</h3>
                    <p className="text-sm text-muted-foreground font-mono mt-1">{customer.phone || 'لا يوجد رقم'}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                    {customer.name.charAt(0)}
                  </div>
                </div>
                
                <div className="flex items-end justify-between mt-6">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">الرصيد / المديونية</p>
                    <p className={`font-bold text-xl ${customer.balance < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                      {Math.abs(customer.balance).toLocaleString()} ر.س
                      {customer.balance < 0 && <span className="text-xs mr-2 font-normal">(عليه)</span>}
                    </p>
                  </div>
                  {customer.balance < 0 && (
                    <button 
                      onClick={() => {
                        const amount = prompt("أدخل قيمة الدفعة (ر.س):");
                        if (amount && !isNaN(Number(amount))) {
                          addPayment.mutate({ id: customer.id, data: { amount: Number(amount) } });
                        }
                      }}
                      className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/20 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                    >
                      <DollarSign className="w-4 h-4" /> سداد دفعة
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
