import { useState } from "react";
import { useListReceipts, useCreateReceipt, useValidateReceipt, useCancelReceipt, useListWarehouses, useListProducts } from "@workspace/api-client-react";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Plus, CheckCircle2, XCircle, Trash2 } from "lucide-react";

export default function Receipts() {
  const [statusFilter, setStatusFilter] = useState("");
  const { data: receipts, isLoading, refetch } = useListReceipts({ status: statusFilter || undefined });
  const { data: warehouses } = useListWarehouses();
  const { data: products } = useListProducts();

  const createMutation = useCreateReceipt();
  const validateMutation = useValidateReceipt();
  const cancelMutation = useCancelReceipt();

  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState<{
    reference: string; toWarehouseId: string; notes: string; items: { productId: string; quantity: number; unitCost: number }[]
  }>({
    reference: "", toWarehouseId: "", notes: "", items: [{ productId: "", quantity: 1, unitCost: 0 }]
  });

  const openAdd = () => {
    setFormData({ reference: "", toWarehouseId: warehouses?.[0]?.id || "", notes: "", items: [{ productId: "", quantity: 1, unitCost: 0 }] });
    setModalOpen(true);
  };

  const handleValidate = async (id: string) => {
    await validateMutation.mutateAsync({ id });
    refetch();
  };

  const handleCancel = async (id: string) => {
    if (!confirm("Cancel this receipt?")) return;
    await cancelMutation.mutateAsync({ id });
    refetch();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.items.length === 0 || !formData.items[0].productId) return alert("Add at least one valid item");
    await createMutation.mutateAsync({ data: formData });
    setModalOpen(false);
    refetch();
  };

  const addItem = () => setFormData(f => ({ ...f, items: [...f.items, { productId: "", quantity: 1, unitCost: 0 }] }));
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
          <h1 className="text-3xl font-display font-bold text-slate-900">Receipts</h1>
          <p className="text-slate-500 mt-1">Incoming stock operations</p>
        </div>
        <Button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20"><Plus className="w-4 h-4 mr-2" /> New Receipt</Button>
      </div>

      <div className="bg-white p-4 rounded-2xl card-shadow border border-slate-100 flex gap-4 items-center">
        <select className="h-11 rounded-xl border-2 border-border px-4 text-sm focus-ring w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="ready">Ready</option>
          <option value="done">Done</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl card-shadow border border-slate-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-100">
              <th className="p-4 text-xs font-semibold text-slate-500 uppercase">Ref / Date</th>
              <th className="p-4 text-xs font-semibold text-slate-500 uppercase">Destination</th>
              <th className="p-4 text-xs font-semibold text-slate-500 uppercase">Items</th>
              <th className="p-4 text-xs font-semibold text-slate-500 uppercase">Status</th>
              <th className="p-4 text-xs font-semibold text-slate-500 uppercase text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? <tr><td colSpan={5} className="p-8 text-center">Loading...</td></tr> : 
             receipts?.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-slate-500">No receipts found.</td></tr> : 
             receipts?.map(r => (
              <tr key={r.id} className="hover:bg-slate-50/50">
                <td className="p-4">
                  <div className="font-bold font-mono text-sm text-slate-900">{r.reference || `#${r.id.slice(0,8)}`}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{formatDate(r.createdAt)}</div>
                </td>
                <td className="p-4 font-medium text-slate-700">{r.toWarehouseName}</td>
                <td className="p-4 text-slate-600">{r.items.reduce((acc, i) => acc + i.quantity, 0)} units</td>
                <td className="p-4"><Badge variant={r.status as any}>{r.status}</Badge></td>
                <td className="p-4 text-right">
                  {(r.status === 'waiting' || r.status === 'ready') && (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" className="text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={() => handleValidate(r.id)} disabled={validateMutation.isPending}><CheckCircle2 className="w-4 h-4 mr-1" /> Validate</Button>
                      <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50 hover:text-red-600" onClick={() => handleCancel(r.id)}><XCircle className="w-4 h-4" /></Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Receipt" className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Reference (Optional)</label>
              <Input value={formData.reference} onChange={e => setFormData({...formData, reference: e.target.value})} placeholder="PO-12345" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Destination Warehouse</label>
              <select required className="flex h-11 w-full rounded-xl border-2 border-border px-4 py-2 text-sm focus-ring" value={formData.toWarehouseId} onChange={e => setFormData({...formData, toWarehouseId: e.target.value})}>
                <option value="" disabled>Select...</option>
                {warehouses?.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Notes</label>
            <Input value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
          </div>
          
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-semibold text-slate-900">Items</h4>
              <Button type="button" size="sm" variant="outline" onClick={addItem}><Plus className="w-3 h-3 mr-1" /> Add Row</Button>
            </div>
            {formData.items.map((item, idx) => (
              <div key={idx} className="flex gap-2 items-center bg-white p-2 rounded-lg border border-slate-100">
                <select required className="flex-1 h-9 rounded-lg border border-border px-2 text-sm focus-ring" value={item.productId} onChange={e => updateItem(idx, 'productId', e.target.value)}>
                  <option value="" disabled>Select Product...</option>
                  {products?.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                </select>
                <Input type="number" min="1" required className="w-24 h-9" placeholder="Qty" value={item.quantity} onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value))} />
                <Input type="number" min="0" step="0.01" className="w-24 h-9" placeholder="Cost" value={item.unitCost} onChange={e => updateItem(idx, 'unitCost', parseFloat(e.target.value))} />
                <button type="button" onClick={() => removeItem(idx)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-md"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMutation.isPending}>Create Receipt</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
