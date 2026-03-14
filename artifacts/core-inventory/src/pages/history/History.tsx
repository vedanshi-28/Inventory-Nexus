import { useState } from "react";
import { useListTransactions, useListWarehouses, useListProducts } from "@workspace/api-client-react";
import { formatDate, downloadCSV } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Download, Filter } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  waiting: "bg-amber-100 text-amber-700",
  ready: "bg-blue-100 text-blue-700",
  done: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-500",
};

const TYPE_COLORS: Record<string, string> = {
  receipt: "bg-emerald-100 text-emerald-700",
  delivery: "bg-red-100 text-red-700",
  transfer: "bg-indigo-100 text-indigo-700",
  adjustment: "bg-violet-100 text-violet-700",
};

export default function History() {
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [productId, setProductId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const { data: warehouses } = useListWarehouses();
  const { data: products } = useListProducts();
  const { data: transactions, isLoading } = useListTransactions({
    type: type || undefined,
    status: status || undefined,
    warehouseId: warehouseId || undefined,
    productId: productId || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  });

  const handleExport = () => {
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    if (status) params.set("status", status);
    if (warehouseId) params.set("warehouseId", warehouseId);
    if (productId) params.set("productId", productId);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    downloadCSV(`/api/transactions/export?${params.toString()}`, "transactions.csv");
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Move History</h1>
          <p className="text-slate-500 mt-1">Complete audit trail of all inventory movements</p>
        </div>
        <Button onClick={handleExport} variant="outline" className="gap-2 border-2">
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      <div className="bg-white p-5 rounded-2xl card-shadow border border-slate-100">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-semibold text-slate-600">Filters</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <select className="h-10 rounded-xl border-2 border-border px-3 text-sm" value={type} onChange={e => setType(e.target.value)}>
            <option value="">All Types</option>
            <option value="receipt">Receipt</option>
            <option value="delivery">Delivery</option>
            <option value="transfer">Transfer</option>
            <option value="adjustment">Adjustment</option>
          </select>
          <select className="h-10 rounded-xl border-2 border-border px-3 text-sm" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="waiting">Waiting</option>
            <option value="ready">Ready</option>
            <option value="done">Done</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select className="h-10 rounded-xl border-2 border-border px-3 text-sm" value={warehouseId} onChange={e => setWarehouseId(e.target.value)}>
            <option value="">All Warehouses</option>
            {warehouses?.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <select className="h-10 rounded-xl border-2 border-border px-3 text-sm" value={productId} onChange={e => setProductId(e.target.value)}>
            <option value="">All Products</option>
            {products?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input type="date" className="h-10 rounded-xl border-2 border-border px-3 text-sm" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From date" />
          <input type="date" className="h-10 rounded-xl border-2 border-border px-3 text-sm" value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="To date" />
        </div>
      </div>

      <div className="bg-white rounded-2xl card-shadow border border-slate-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              {["Date", "Type", "Reference", "Status", "Warehouse(s)", "Items", "User"].map(h => (
                <th key={h} className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {isLoading ? (
              <tr><td colSpan={7} className="px-6 py-10 text-center text-slate-400">Loading...</td></tr>
            ) : !transactions?.length ? (
              <tr><td colSpan={7} className="px-6 py-16 text-center text-slate-400">No transactions found</td></tr>
            ) : transactions.map(t => {
              const warehouseInfo = [t.fromWarehouseName, t.toWarehouseName].filter(Boolean).join(" → ") || "—";
              const itemsSummary = t.items?.map(i => `${i.productName} ×${i.quantity}`).join(", ") || "—";
              return (
                <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">{formatDate(t.createdAt?.toString())}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${TYPE_COLORS[t.type] || ""}`}>{t.type}</span>
                  </td>
                  <td className="px-6 py-4 font-mono text-sm text-slate-800">{t.reference || "—"}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[t.status] || ""}`}>{t.status}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{warehouseInfo}</td>
                  <td className="px-6 py-4 text-sm text-slate-600 truncate max-w-xs" title={itemsSummary}>{itemsSummary}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">{t.userName || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
