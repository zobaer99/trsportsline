"use client";

import { useState, type FormEvent } from "react";
import { Plus, Save, Trash2 } from "lucide-react";

export type CategoryRow = { id: number; name: string; slug: string; description?: string | null; sort_order: number; is_active: boolean };
type Save = (path: string, method: string, value: unknown, success?: string) => Promise<boolean>;

const input = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900";
const label = "mb-1.5 block text-xs font-semibold text-slate-600";

export default function CategoriesPanel({ items, counts, save }: { items: CategoryRow[]; counts: Record<string, number>; save: Save }) {
  const nextOrder = Math.max(0, ...items.map((item) => item.sort_order)) + 10;
  const blank = { name: "", description: "", sort_order: nextOrder };
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<typeof blank | null>(null);
  const value = form || blank;
  const change = (patch: Partial<typeof blank>) => setForm((current) => ({ ...(current || blank), ...patch }));
  const reset = () => { setEditing(null); setForm(null); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (await save(editing ? `/admin/categories/${editing}` : "/admin/categories", editing ? "PUT" : "POST", value, editing ? "Category updated." : "Category added.")) reset();
  };

  return <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
    <section className="content-start overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr>{["Category", "Products", "Order", "Status", ""].map((text) => <th key={text} className="px-4 py-3">{text}</th>)}</tr></thead>
        <tbody>{items.map((item) => <tr key={item.id} className="border-t border-slate-100">
          <td className="px-4 py-3"><strong className="block">{item.name}</strong><span className="text-[10px] text-slate-400">/category/{item.slug}</span></td>
          <td className="px-4 py-3">{counts[item.name] || 0}</td>
          <td className="px-4 py-3">{item.sort_order}</td>
          <td className="px-4 py-3"><button type="button" onClick={() => void save(`/admin/categories/${item.id}`, "PATCH", { is_active: !item.is_active }, item.is_active ? "Category hidden. Its products are hidden too." : "Category is visible again.")} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${item.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{item.is_active ? "Active" : "Hidden"}</button></td>
          <td className="px-4 py-3"><div className="flex items-center justify-end gap-3">
            <button type="button" className="font-bold text-lime-800" onClick={() => { setEditing(item.id); setForm({ name: item.name, description: item.description || "", sort_order: item.sort_order }); }}>Edit</button>
            <button type="button" className="flex items-center gap-1 font-bold text-red-600" onClick={() => { if (window.confirm(`Delete the category "${item.name}"? Its products are not deleted.`)) void save(`/admin/categories/${item.id}`, "DELETE", {}, "Category deleted."); }}><Trash2 size={12}/> Delete</button>
          </div></td>
        </tr>)}</tbody>
      </table>
      {!items.length && <p className="p-8 text-center text-sm text-slate-400">No categories yet.</p>}
    </section>
    <form onSubmit={submit} className="order-first grid content-start gap-4 rounded-xl border border-slate-200 bg-white p-5 xl:order-last">
      <h2 className="font-bold">{editing ? "Edit category" : "New category"}</h2>
      <label><span className={label}>Name</span><input required maxLength={80} value={value.name} onChange={(event) => change({ name: event.target.value })} className={input}/></label>
      <label><span className={label}>Description (shown on the category page)</span><textarea rows={3} maxLength={500} value={value.description} onChange={(event) => change({ description: event.target.value })} className={input}/></label>
      <label><span className={label}>Order (small numbers first)</span><input type="number" min="0" value={value.sort_order} onChange={(event) => change({ sort_order: Number(event.target.value) })} className={input}/></label>
      <div className="flex gap-2">
        <button className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white">{editing ? <Save size={14}/> : <Plus size={14}/>}{editing ? "Save category" : "Add category"}</button>
        {editing && <button type="button" onClick={reset} className="rounded-lg border border-slate-200 px-3 text-xs font-semibold">Cancel</button>}
      </div>
    </form>
  </div>;
}
