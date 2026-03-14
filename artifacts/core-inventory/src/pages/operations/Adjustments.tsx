import { useState } from "react";
import { useListAdjustments, useCreateAdjustment, useListWarehouses, useListProducts } from "@workspace/api-client-react";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Plus, Trash2 } from "lucide-react";

export default function Adjustments() {
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const { data: adjustments, isLoading, refetch } = useListAdjustments({ warehouseId: warehouseFilter || undefined });
  const { data: warehouses } = useListWarehouses();
  const { data: products } = useListProducts();

  const createMutation = useCreateAdjustment();

  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState<{
    reference: string; warehouseId: string; notes: string;
    items: { productId: string; quantity: number }[]
  }>({ reference: "", warehouseId: "", notes: "", items: [{ productId: "", quantity: 0 }] });

  const openAdd = () => {
    setFormData({ reference: "", warehouseId: warehouses?.[0]?.id || "", notes: "", items: [{ productId: "", quantity: 0 }] });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.items[0]?.productId) return alert("Add at least one item");
    await createMutation.mutateAsync({ data: formData });
    setModalOpen(false);
    refetch();
  };

  const addItem = () => setFormData(f => ({ ...f, items: [...f.items, { productId: "", quantity: 0 }] }));
  const removeItem = (i: number) => setFormData(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const updateItem = (i: number, key: string, value: any) => {
    const items = [...formData.items];
    items[i] = { ...items[i], [key]: value };
    setFormData({ ...formData, items });
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Adjustments</h1>
          <p className="text-slate-500 mt-1">Correct stock discrepancies with counted quantities</p>
        </div>
        <Button onClick={openAdd} className="bg-violet-600 hover:bg-violet-700 shadow-violet-600/20">
          <Plus className="w-4 h-4 mr-2" /> New Adjustment
        </Button>
      </div>

      <div className="bg-white p-4 rounded-2xl card-shadow border border-slate-100">
        <select className="h-11 rounded-xl border-2 border-border px-4 text-sm w-48" value={warehouseFilter} onChange={e => setWarehouseFilter(e.target.value)}>
          <option value="">All Warehouses</option>
          {warehouses?.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl card-shadow border border-slate-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              {["Reference", "Date", "Warehouse", "Items", "Notes"].map(h => (
                <th key={h} className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {isLoading ? (
              <tr><td colSpan={5} className="px-6 py-10 text-center text-slate-400">Loading...</td></tr>
            ) : !adjustments?.length ? (
              <tr><td colSpan={5} className="px-6 py-16 text-center text-slate-400">No adjustments found</td></tr>
            ) : adjustments.map(a => (
              <tr key={a.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-mono text-sm font-medium text-slate-900">{a.reference || "—"}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{formatDate(a.createdAt?.toString())}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{a.toWarehouseName || "—"}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{a.items?.length || 0} items</td>
                <td className="px-6 py-4 text-sm text-slate-500 truncate max-w-xs">{a.notes || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Stock Adjustment">
        <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
          <strong>Note:</strong> Enter the actual counted quantity for each product. This will set the stock to this exact number.
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Warehouse *</label>
            <select required className="w-full h-11 rounded-xl border-2 border-border px-4 text-sm" value={formData.warehouseId} onChange={e => setFormData({ ...formData, warehouseId: e.target.value })}>
              {warehouses?.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Reference</label>
            <input className="w-full h-11 rounded-xl border-2 border-border px-4 text-sm" placeholder="ADJ-001 (optional)" value={formData.reference} onChange={e => setFormData({ ...formData, reference: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Items (counted quantities) *</label>
            <div className="space-y-2">
              {formData.items.map((item, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select className="flex-1 h-11 rounded-xl border-2 border-border px-4 text-sm" value={item.productId} onChange={e => updateItem(i, "productId", e.target.value)} required>
                    <option value="">Select product...</option>
                    {products?.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                  </select>
                  <input type="number" min="0" className="w-28 h-11 rounded-xl border-2 border-border px-4 text-sm" placeholder="Qty" value={item.quantity} onChange={e => updateItem(i, "quantity", parseInt(e.target.value) || 0)} />
                  {formData.items.length > 1 && (
                    <button type="button" onClick={() => removeItem(i)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={addItem} className="mt-2 text-sm text-primary hover:underline font-medium">+ Add item</button>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Reason / Notes</label>
            <textarea className="w-full rounded-xl border-2 border-border px-4 py-3 text-sm resize-none h-20" placeholder="Reason for adjustment..." value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-700" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Applying..." : "Apply Adjustment"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
