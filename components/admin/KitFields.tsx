"use client";

import type { ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import JerseyBack from "@/components/JerseyBack";

export type KitRow = { key: "away" | "third"; image_url: string; back_image_url?: string | null; color?: string | null; accent?: string | null };
type Upload = (label: string, value: string, onChange: (url: string) => void) => ReactNode;

export function KitColors({ color, accent, showPreview, onChange }: { color: string; accent: string; showPreview: boolean; onChange: (change: { color?: string; accent?: string }) => void }) {
  return <div className="flex items-end gap-3">
    <label className="text-xs font-semibold text-slate-600">Kit colour<input type="color" value={color} onChange={(event) => onChange({ color: event.target.value })} className="mt-1.5 block h-9 w-16 cursor-pointer"/></label>
    <label className="text-xs font-semibold text-slate-600">Trim colour<input type="color" value={accent} onChange={(event) => onChange({ accent: event.target.value })} className="mt-1.5 block h-9 w-16 cursor-pointer"/></label>
    {showPreview && <div className="ml-auto text-center"><JerseyBack color={color} accent={accent} className="h-24" label="Drawn back preview"/><span className="block text-[10px] text-slate-400">Back shown to buyers</span></div>}
  </div>;
}

/** Optional away and third kits. The main photos above are always the home kit. */
export default function ExtraKits({ kits, onChange, upload }: { kits: KitRow[]; onChange: (update: (current: KitRow[]) => KitRow[]) => void; upload: Upload }) {
  const patch = (key: KitRow["key"], change: Partial<KitRow>) => onChange((current) => current.map((kit) => kit.key === key ? { ...kit, ...change } : kit));
  return <div className="grid gap-3">
    {(["away", "third"] as const).map((key) => {
      const kit = kits.find((entry) => entry.key === key);
      const label = key === "away" ? "Away kit" : "Third kit";
      if (!kit) return <button key={key} type="button" onClick={() => onChange((current) => [...current, { key, image_url: "", back_image_url: "", color: "#ffffff", accent: "#14213d" }])} className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2.5 text-xs font-bold text-slate-600"><Plus size={13}/> Add {label.toLowerCase()} (optional)</button>;
      return <fieldset key={key} className="grid gap-3 rounded-lg border border-slate-200 p-3">
        <div className="flex items-center justify-between"><strong className="text-xs">{label}</strong><button type="button" onClick={() => onChange((current) => current.filter((entry) => entry.key !== key))} className="flex items-center gap-1 text-[11px] font-semibold text-red-600"><Trash2 size={12}/> Remove</button></div>
        {upload(`${label} front image (required)`, kit.image_url, (image_url) => patch(key, { image_url }))}
        {upload(`${label} back image`, kit.back_image_url || "", (back_image_url) => patch(key, { back_image_url }))}
        <KitColors color={kit.color || "#ffffff"} accent={kit.accent || "#14213d"} showPreview={!kit.back_image_url} onChange={(change) => patch(key, change)}/>
      </fieldset>;
    })}
  </div>;
}
