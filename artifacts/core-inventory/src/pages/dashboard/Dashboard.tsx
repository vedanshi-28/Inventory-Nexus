import { useGetDashboardKpis, useGetDashboardCharts } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { Package, AlertTriangle, ArrowDownToLine, ArrowUpFromLine, ArrowRightLeft, DollarSign } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid, BarChart, Bar, Legend } from "recharts";

export default function Dashboard() {
  const { data: kpis, isLoading: kpisLoading } = useGetDashboardKpis();
  const { data: charts, isLoading: chartsLoading } = useGetDashboardCharts();

  if (kpisLoading || chartsLoading) {
    return <div className="flex h-[50vh] items-center justify-center"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>;
  }

  const COLORS = ['#4F46E5', '#06B6D4', '#10B981', '#F59E0B', '#F43F5E'];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-display font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Overview of your inventory operations</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { title: "Total Products", value: kpis?.totalProducts, icon: Package, color: "text-blue-500", bg: "bg-blue-50" },
          { title: "Low Stock Items", value: kpis?.lowStockItems, icon: AlertTriangle, color: "text-red-500", bg: "bg-red-50" },
          { title: "Pending Receipts", value: kpis?.pendingReceipts, icon: ArrowDownToLine, color: "text-emerald-500", bg: "bg-emerald-50" },
          { title: "Pending Deliveries", value: kpis?.pendingDeliveries, icon: ArrowUpFromLine, color: "text-amber-500", bg: "bg-amber-50" },
          { title: "Active Transfers", value: kpis?.scheduledTransfers, icon: ArrowRightLeft, color: "text-indigo-500", bg: "bg-indigo-50" },
          { title: "Total Value", value: formatCurrency(kpis?.totalStockValue), icon: DollarSign, color: "text-violet-500", bg: "bg-violet-50" },
        ].map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="bg-white rounded-2xl p-5 card-shadow border border-slate-100">
              <div className="flex items-center justify-between">
                <div className={`p-3 rounded-xl ${kpi.bg} ${kpi.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-medium text-slate-500">{kpi.title}</h3>
                <p className="text-2xl font-bold text-slate-900 mt-1">{kpi.value || 0}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 card-shadow border border-slate-100">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Movement Over Time (Last 7 Days)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts?.movementsOverTime || []} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" />
                <Line type="monotone" dataKey="incoming" name="Incoming Items" stroke="#10B981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="outgoing" name="Outgoing Items" stroke="#F43F5E" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart */}
        <div className="bg-white rounded-2xl p-6 card-shadow border border-slate-100">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Stock Value by Category</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts?.stockByCategory || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  nameKey="category"
                >
                  {(charts?.stockByCategory || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value as number)} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {(charts?.stockByCategory || []).map((entry, index) => (
              <div key={index} className="flex items-center text-xs text-slate-600 font-medium">
                <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                {entry.category}
              </div>
            ))}
          </div>
        </div>

        {/* Top Low Stock */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-6 card-shadow border border-slate-100">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Top Low Stock Items</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.lowStockItems || []} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis dataKey="name" type="category" width={150} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" />
                <Bar dataKey="totalStock" name="Current Stock" fill="#F43F5E" radius={[0, 4, 4, 0]} barSize={16} />
                <Bar dataKey="reorderLevel" name="Reorder Level" fill="#cbd5e1" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
