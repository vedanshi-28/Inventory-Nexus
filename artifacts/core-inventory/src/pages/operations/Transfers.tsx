import { useState } from "react";
import { useListTransfers, useCreateTransfer, useValidateTransfer, useCancelTransfer, useListWarehouses, useListProducts } from "@workspace/api-client-react";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Plus, CheckCircle2, XCircle, Trash2, ArrowRightLeft } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  waiting: "bg-amber-100 text-amber-700 border-amber-200",
  ready: "bg-blue-100 text-blue-700 border-blue-200",
  done: "bg-emerald-100 text-emerald-700 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-500 border-slate-200",
};

export default function Transfers() {
  const [statusFilter, setStatusFilter] = useState("");
  const { data: transfers, isLoading, refetch } = useListTransfers({ status: statusFilter || undefined });
  const { data: warehouses } = useListWarehouses();
  const { data: products } = useListProducts();

  const createMutation = useCreateTransfer();
  const validateMutation = useValidateTransfer();
  const cancelMutation = useCancelTransfer();

  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState<{
    reference: string; fromWarehouseId: string; toWarehouseId: string; notes: string;
    items: { productId: string; quantity: number }[]
  }>({ reference: "", fromWarehouseId: "", toWarehouseId: "", notes: "", items: [{ productId: "", quantity: 1 }] });

  const openAdd = () => {
    const wh = warehouses || [];
    setFormData({ reference: "", fromWarehouseId: wh[0]?.id || "", toWarehouseId: wh[1]?.id || wh[0]?.id || "", notes: "", items: [{ productId: "", quantity: 1 }] });
    setModalOpen(true);
  };

  const handleValidate = async (id: string) => {
    try {
      await validateMutation.mutateAsync({ id });
      refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Validation failed. Check stock availability.");
    }
  };

  const handleCancel = async (id: string) => {
    if (!confirm("Cancel this transfer?")) return;
    await cancelMutation.mutateAsync({ id });
    refetch();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.items[0]?.productId) return alert("Add at least one item");
    if (formData.fromWarehouseId === formData.toWarehouseId) return alert("Source and destination warehouses must be different");
    await createMutation.mutateAsync({ data: formData });
    setModalOpen(false);
    refetch();
  };

  const addItem = () => setFormData(f => ({ ...f, items: [...f.items, { productId: "", quantity: 1 }] }));
  const removeItem = (i: number) => setFormData(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const updateItem = (i: number, key: string, value: any) => {
    const newItems = [...formData.items];
    newItems[i] = { ...newItems[i], [key]: value };
    setFormData({ ...formData, items: newItems });
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Transfers</h1>
          <p className="text-slate-500 mt-1">Internal warehouse transfers</p>
        </div>
        <Button onClick={openAdd} className="bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20">
          <Plus className="w-4 h-4 mr-2" /> New Transfer
        </Button>
      </div>

      <div className="bg-white p-4 rounded-2xl card-shadow border border-slate-100">
        <select className="h-11 rounded-xl border-2 border-border px-4 text-sm w-48" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="waiting">Waiting</option>
          <option value="ready">Ready</option>
          <option value="done">Done</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl card-shadow border border-slate-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              {["Reference", "Date", "From", "To", "Status", "Items", "Actions"].map(h => (
                <th key={h} className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {isLoading ? (
              <tr><td colSpan={7} className="px-6 py-10 text-center text-slate-400">Loading...</td></tr>
            ) : (transfers?.length === 0) ? (
              <tr><td colSpan={7} className="px-6 py-16 text-center text-slate-400">No transfers found</td></tr>
            ) : transfers?.map(t => (
              <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-mono text-sm font-medium text-slate-900">{t.reference || "—"}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{formatDate(t.createdAt?.toString())}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{t.fromWarehouseName || "—"}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{t.toWarehouseName || "—"}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[t.status] || ""}`}>
                    {t.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-slate-600">{t.items?.length || 0} items</td>
                <td className="px-6 py-4 flex items-center gap-2">
                  {(t.status === "waiting" || t.status === "ready") && (
                    <button onClick={() => handleValidate(t.id)} title="Validate" className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors">
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  {t.status !== "done" && t.status !== "cancelled" && (
                    <button onClick={() => handleCancel(t.id)} title="Cancel" className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors">
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Internal Transfer">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">From Warehouse *</label>
              <select required className="w-full h-11 rounded-xl border-2 border-border px-4 text-sm" value={formData.fromWarehouseId} onChange={e => setFormData({ ...formData, fromWarehouseId: e.target.value })}>
                {warehouses?.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">To Warehouse *</label>
              <select required className="w-full h-11 rounded-xl border-2 border-border px-4 text-sm" value={formData.toWarehouseId} onChange={e => setFormData({ ...formData, toWarehouseId: e.target.value })}>
                {warehouses?.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Reference</label>
            <input className="w-full h-11 rounded-xl border-2 border-border px-4 text-sm" placeholder="TRF-001 (optional)" value={formData.reference} onChange={e => setFormData({ ...formData, reference: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Items *</label>
            <div className="space-y-2">
              {formData.items.map((item, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select className="flex-1 h-11 rounded-xl border-2 border-border px-4 text-sm" value={item.productId} onChange={e => updateItem(i, "productId", e.target.value)} required>
                    <option value="">Select product...</option>
                    {products?.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                  </select>
                  <input type="number" min="1" className="w-24 h-11 rounded-xl border-2 border-border px-4 text-sm" value={item.quantity} onChange={e => updateItem(i, "quantity", parseInt(e.target.value))} />
                  {formData.items.length > 1 && (
                    <button type="button" onClick={() => removeItem(i)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={addItem} className="mt-2 text-sm text-primary hover:underline font-medium">+ Add item</button>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Notes</label>
            <textarea className="w-full rounded-xl border-2 border-border px-4 py-3 text-sm resize-none h-20" placeholder="Optional notes..." value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Transfer"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
