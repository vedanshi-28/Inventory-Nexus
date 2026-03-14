import { useState } from "react";
import { useListProducts, useListCategories, useListWarehouses, useCreateProduct, useDeleteProduct, useUpdateProduct } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { cn, downloadCSV, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Search, Plus, Download, Edit, Trash2 } from "lucide-react";

export default function Products() {
  const { user } = useAuth();
  const isManager = user?.role === "manager";
  
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [lowStock, setLowStock] = useState(false);
  
  const { data: products, isLoading, refetch } = useListProducts({ search, categoryId: categoryId || undefined, lowStock: lowStock ? true : undefined });
  const { data: categories } = useListCategories();
  const { data: warehouses } = useListWarehouses();
  
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ sku: "", name: "", categoryId: "", unit: "", reorderLevel: 0, cost: 0 });

  const openAdd = () => {
    setEditingId(null);
    setFormData({ sku: "", name: "", categoryId: categories?.[0]?.id || "", unit: "pcs", reorderLevel: 10, cost: 0 });
    setModalOpen(true);
  };

  const openEdit = (product: any) => {
    setEditingId(product.id);
    setFormData({ sku: product.sku, name: product.name, categoryId: product.categoryId, unit: product.unit, reorderLevel: product.reorderLevel || 0, cost: product.cost || 0 });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    await deleteMutation.mutateAsync({ id });
    refetch();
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
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Products</h1>
          <p className="text-slate-500 mt-1">Manage your inventory catalog</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => downloadCSV('/api/products/export', 'products.csv')}>
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
          {isManager && (
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4 mr-2" /> Add Product
            </Button>
          )}
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl card-shadow border border-slate-100 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input 
            className="pl-10" 
            placeholder="Search SKU or Name..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select 
          className="h-11 rounded-xl border-2 border-border bg-white px-4 text-sm focus-ring w-full md:w-48"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories?.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer whitespace-nowrap">
          <input 
            type="checkbox" 
            className="w-5 h-5 rounded text-primary focus:ring-primary border-slate-300"
            checked={lowStock}
            onChange={(e) => setLowStock(e.target.checked)}
          />
          Low Stock Only
        </label>
      </div>

      <div className="bg-white rounded-2xl card-shadow border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100">
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">SKU</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Product</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Stock</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Cost</th>
                {isManager && <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-500">Loading products...</td></tr>
              ) : products?.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-500">No products found.</td></tr>
              ) : (
                products?.map((p) => {
                  const isLow = p.reorderLevel != null && p.totalStock <= p.reorderLevel;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-mono text-sm text-slate-600">{p.sku}</td>
                      <td className="p-4">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">Unit: {p.unit}</div>
                      </td>
                      <td className="p-4"><Badge variant="outline">{p.categoryName}</Badge></td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <span className={cn("font-bold", isLow ? "text-red-600" : "text-emerald-600")}>
                            {p.totalStock}
                          </span>
                          {isLow && <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Low</Badge>}
                        </div>
                      </td>
                      <td className="p-4 text-slate-600">{formatCurrency(p.cost)}</td>
                      {isManager && (
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => openEdit(p)} className="p-2 text-slate-400 hover:text-primary transition-colors bg-slate-50 rounded-lg hover:bg-primary/10"><Edit className="w-4 h-4" /></button>
                            <button onClick={() => handleDelete(p.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors bg-slate-50 rounded-lg hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Product" : "Add Product"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">SKU</label>
              <Input required value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
              <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <select required className="flex h-11 w-full rounded-xl border-2 border-border px-4 py-2 text-sm focus-ring" value={formData.categoryId} onChange={e => setFormData({...formData, categoryId: e.target.value})}>
                <option value="" disabled>Select Category</option>
                {categories?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Unit</label>
              <Input required value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} placeholder="pcs, kg, box" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Reorder Level</label>
              <Input type="number" min="0" required value={formData.reorderLevel} onChange={e => setFormData({...formData, reorderLevel: parseInt(e.target.value) || 0})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Unit Cost</label>
              <Input type="number" min="0" step="0.01" required value={formData.cost} onChange={e => setFormData({...formData, cost: parseFloat(e.target.value) || 0})} />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>Save Product</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
