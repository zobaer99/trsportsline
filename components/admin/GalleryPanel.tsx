"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { KitColors } from "@/components/admin/KitFields";
import type { GalleryItem } from "@/lib/catalog";

export type GalleryRow = GalleryItem & { id: number; sort_order: number; is_active: boolean };
type Form = Omit<GalleryRow, "id">;
type Upload = (label: string, value: string, onChange: (url: string) => void) => ReactNode;
type Save = (path: string, method: string, value: unknown, success?: string) => Promise<boolean>;

const types = { jersey: "Jersey", team: "Team photo", banner: "Banner" } as const;
const blank = (sortOrder: number): Form => ({ type: "jersey", title: "", sport: "Football", front_image: "", back_image: "", color: "#14213d", accent: "#d4a84b", sort_order: sortOrder, is_active: true });
const input = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900";
const label = "mb-1.5 block text-xs font-semibold text-slate-600";

export default function GalleryPanel({ items, save, upload }: { items: GalleryRow[]; save: Save; upload: Upload }) {
  const nextOrder = Math.max(0, ...items.map((item) => item.sort_order)) + 10;
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [problem, setProblem] = useState("");
  const value = form || blank(nextOrder);
  const change = (patch: Partial<Form>) => setForm((current) => ({ ...(current || blank(nextOrder)), ...patch }));
  const reset = () => { setEditing(null); setForm(null); setProblem(""); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!value.front_image) return setProblem("Upload the photo first.");
    setProblem("");
    if (await save(editing ? `/admin/gallery/${editing}` : "/admin/gallery", editing ? "PUT" : "POST", value, editing ? "Gallery photo updated." : "Gallery photo added.")) reset();
  };

  return <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
    <section className="grid content-start grid-cols-2 gap-3 md:grid-cols-3">
      {items.map((item) => <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-3">
        <img src={item.front_image} alt="" className="aspect-square w-full rounded-lg object-contain"/>
        <div className="mt-2 truncate text-xs font-bold">{item.title}</div>
        <div className="text-[10px] text-slate-400">{types[item.type]} · order {item.sort_order}</div>
        <div className="mt-2 flex items-center gap-3 text-[11px] font-bold">
          <button type="button" className="text-lime-800" onClick={() => { const { id, ...rest } = item; setEditing(id); setForm(rest); setProblem(""); document.getElementById("gallery-form")?.scrollIntoView({ behavior: "smooth" }); }}>Edit</button>
          <button type="button" className="text-slate-500" onClick={() => void save(`/admin/gallery/${item.id}`, "PATCH", { is_active: !item.is_active }, "Visibility updated.")}>{item.is_active ? "Visible" : "Hidden"}</button>
          <button type="button" aria-label={`Delete ${item.title}`} className="ml-auto flex items-center gap-1 text-red-600" onClick={() => { if (window.confirm(`Delete "${item.title}" from the gallery?`)) void save(`/admin/gallery/${item.id}`, "DELETE", {}, "Gallery photo deleted."); }}><Trash2 size={13}/> Delete</button>
        </div>
      </article>)}
      {!items.length && <p className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">No gallery photos yet.</p>}
    </section>
    <form id="gallery-form" onSubmit={submit} className="order-first grid scroll-mt-20 content-start gap-4 rounded-xl border border-slate-200 bg-white p-5 xl:order-last">
      <h2 className="font-bold">{editing ? "Edit gallery photo" : "Add to gallery"}</h2>
      <label><span className={label}>Show as</span><select value={value.type} onChange={(event) => change({ type: event.target.value as Form["type"] })} className={input}>{Object.entries(types).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      <label><span className={label}>{value.type === "team" ? "Caption" : "Title"}</span><input required maxLength={180} value={value.title} onChange={(event) => change({ title: event.target.value })} className={input}/></label>
      {value.type === "jersey" && <label><span className={label}>Sport</span><input maxLength={40} value={value.sport || ""} onChange={(event) => change({ sport: event.target.value })} className={input}/></label>}
      {upload(value.type === "jersey" ? "Front photo" : "Photo", value.front_image, (front_image) => change({ front_image }))}
      {value.type === "jersey" && <>
        {upload("Back photo (optional)", value.back_image || "", (back_image) => change({ back_image }))}
        <KitColors color={value.color || "#14213d"} accent={value.accent || "#d4a84b"} showPreview={!value.back_image} onChange={(patch) => change(patch)}/>
      </>}
      <label><span className={label}>Order (small numbers first)</span><input type="number" min="0" value={value.sort_order} onChange={(event) => change({ sort_order: Number(event.target.value) })} className={input}/></label>
      {problem && <p role="alert" className="text-xs text-red-600">{problem}</p>}
      <div className="flex gap-2">
        <button className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white">{editing ? <Save size={14}/> : <Plus size={14}/>}{editing ? "Save photo" : "Add photo"}</button>
        {editing && <button type="button" onClick={reset} className="rounded-lg border border-slate-200 px-3 text-xs font-semibold">Cancel</button>}
      </div>
    </form>
  </div>;
}
