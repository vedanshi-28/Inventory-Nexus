import { useState } from "react";
import { useListWarehouses, useCreateWarehouse, useUpdateWarehouse, useDeleteWarehouse } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Plus, Edit, Trash2, MapPin } from "lucide-react";

export default function Warehouses() {
  const { data: warehouses, isLoading, refetch } = useListWarehouses();
  const createMutation = useCreateWarehouse();
  const updateMutation = useUpdateWarehouse();
  const deleteMutation = useDeleteWarehouse();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: "", location: "" });

  const openAdd = () => {
    setEditingId(null);
    setFormData({ name: "", location: "" });
    setModalOpen(true);
  };

  const openEdit = (wh: any) => {
    setEditingId(wh.id);
    setFormData({ name: wh.name, location: wh.location || "" });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete warehouse? This might fail if inventory exists.")) return;
    try {
      await deleteMutation.mutateAsync({ id });
      refetch();
    } catch (e: any) {
      alert(e.message || "Failed to delete");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await updateMutation.mutateAsync({ id: editingId, data: formData });
    } else {
      await createMutation.mutateAsync({ data: formData });
    }
    setModalOpen(false);
    refetch();
  };

  return (
    <div className="space-y-6 animate-in fade-in max-w-5xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Warehouses</h1>
          <p className="text-slate-500 mt-1">Manage storage locations</p>
        </div>
        <Button onClick={openAdd}><Plus className="w-4 h-4 mr-2" /> Add Warehouse</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full p-8 text-center text-slate-500">Loading...</div>
        ) : warehouses?.length === 0 ? (
          <div className="col-span-full p-8 text-center text-slate-500 bg-white rounded-2xl card-shadow border border-slate-100">No warehouses found.</div>
        ) : (
          warehouses?.map((wh) => (
            <div key={wh.id} className="bg-white rounded-2xl p-6 card-shadow border border-slate-100 hover:shadow-xl transition-all group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                  <MapPin className="w-6 h-6" />
                </div>
                <div className="flex opacity-0 group-hover:opacity-100 transition-opacity gap-1">
                  <button onClick={() => openEdit(wh)} className="p-1.5 text-slate-400 hover:text-primary transition-colors"><Edit className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete(wh.id)} className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <h3 className="text-xl font-bold text-slate-900">{wh.name}</h3>
              <p className="text-slate-500 mt-2 text-sm">{wh.location || "No location set"}</p>
            </div>
          ))
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Warehouse" : "Add Warehouse"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
            <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Location / Address (Optional)</label>
            <Input value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
