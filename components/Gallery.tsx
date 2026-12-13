"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import JerseyBack from "@/components/JerseyBack";
import type { GalleryItem } from "@/lib/catalog";

type Open = { tab: "kits" | "teams"; index: number };

function BackSide({ kit, className }: { kit: GalleryItem; className: string }) {
  return kit.back_image
    ? <img src={kit.back_image} alt={`${kit.title} back`} loading="lazy" className={`${className} object-contain`}/>
    : <JerseyBack color={kit.color || undefined} accent={kit.accent || undefined} className={className} label={`${kit.title} back design`}/>;
}

function KitCard({ kit, onOpen }: { kit: GalleryItem; onOpen: () => void }) {
  const [side, setSide] = useState<"front" | "back">("front");
  return <article className="min-w-0">
    <button type="button" onClick={onOpen} className="block aspect-[.8] w-full overflow-hidden bg-[#1b1b1e]" aria-label={`Open ${kit.title} front and back`}>
      {side === "front" ? <img src={kit.front_image} alt={`${kit.title} front`} loading="lazy" className="h-full w-full object-contain"/> : <BackSide kit={kit} className="h-full w-full"/>}
    </button>
    <div className="pt-3 text-xs font-bold">{kit.title}</div>
    <div className="mt-2 flex items-center justify-between gap-2">
      <div className="flex gap-1">{(["front", "back"] as const).map((value) => <button key={value} type="button" onClick={() => setSide(value)} aria-pressed={side === value} className={`border px-2.5 py-1 text-[9px] font-bold uppercase ${side === value ? "border-lime text-lime" : "border-white/15 text-zinc-400"}`}>{value}</button>)}</div>
      <span className="text-[9px] uppercase text-zinc-500">{side === "back" && !kit.back_image ? "Design preview" : kit.sport}</span>
    </div>
  </article>;
}

export default function Gallery({ items, title, subtitle }: { items: GalleryItem[]; title?: string; subtitle?: string }) {
  const kits = items.filter((item) => item.type === "jersey");
  const photos = items.filter((item) => item.type === "team");
  const banner = items.find((item) => item.type === "banner");
  const [tab, setTab] = useState<"kits" | "teams">(kits.length ? "kits" : "teams");
  const [open, setOpen] = useState<Open | null>(null);
  const count = open?.tab === "teams" ? photos.length : kits.length;
  const move = (direction: number) => setOpen((current) => current && { ...current, index: (current.index + direction + count) % count });

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
      if (event.key === "ArrowLeft") move(-1);
      if (event.key === "ArrowRight") move(1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open?.tab, Boolean(open)]);

  const kit = open?.tab === "kits" ? kits[open.index] : null;
  const photo = open?.tab === "teams" ? photos[open.index] : null;

  if (!kits.length && !photos.length && !banner) return null;
  return <section id="gallery" className="section"><div className="container">
    <div className="section-head"><div><div className="eyebrow">Gallery</div><h2 className="display section-title">{title || "Our work."}</h2><p className="mt-2 text-xs text-zinc-500">{subtitle || "Real kits we have designed, printed and delivered."}</p></div></div>
    {banner && <Link href="/category/player-edition" className="mb-6 block overflow-hidden"><img src={banner.front_image} alt={banner.title} loading="lazy" className="w-full"/></Link>}
    <div className="mb-6 flex gap-2">{([["kits", "Jerseys"], ["teams", "Teams in our kits"]] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setTab(value)} aria-pressed={tab === value} className={`pill ${tab === value ? "active" : ""}`} style={{ background: tab === value ? undefined : "transparent" }}>{label}</button>)}</div>
    {tab === "kits"
      ? <div className="product-grid">{kits.map((entry, index) => <KitCard key={entry.id ?? entry.front_image} kit={entry} onOpen={() => setOpen({ tab: "kits", index })}/>)}</div>
      : <div className="columns-2 gap-3 md:columns-3">{photos.map((entry, index) => <button key={entry.id ?? entry.front_image} type="button" onClick={() => setOpen({ tab: "teams", index })} className="mb-3 block w-full break-inside-avoid overflow-hidden"><img src={entry.front_image} alt={entry.title} loading="lazy" className="w-full transition duration-300 hover:scale-105"/></button>)}</div>}
    <div className="mt-8 flex justify-center"><Link href="/custom-jersey" className="button button-lime">Get a kit like this <ArrowRight size={15}/></Link></div>
  </div>
  {open && <div className="fixed inset-0 z-[90] flex flex-col bg-black/95 p-4 text-[#f5f5f2]" role="dialog" aria-modal="true" aria-label="Gallery viewer" onClick={() => setOpen(null)}>
    <div className="flex items-center justify-between gap-3"><strong className="text-sm">{kit?.title || photo?.title}</strong><button type="button" onClick={() => setOpen(null)} aria-label="Close gallery" className="p-2"><X/></button></div>
    <div className="min-h-0 flex-1 py-3" onClick={(event) => event.stopPropagation()}>
      {kit ? <div className="grid h-full grid-rows-2 gap-3 sm:grid-cols-2 sm:grid-rows-1">
        <figure className="flex min-h-0 flex-col"><img src={kit.front_image} alt={`${kit.title} front`} className="min-h-0 w-full flex-1 object-contain"/><figcaption className="pt-2 text-center text-[10px] font-bold uppercase">Front</figcaption></figure>
        <figure className="flex min-h-0 flex-col"><BackSide kit={kit} className="min-h-0 w-full flex-1"/><figcaption className="pt-2 text-center text-[10px] font-bold uppercase">{kit.back_image ? "Back" : "Back · design preview"}</figcaption></figure>
      </div> : photo && <img src={photo.front_image} alt={photo.title} className="h-full w-full object-contain"/>}
    </div>
    <div className="flex items-center justify-center gap-6" onClick={(event) => event.stopPropagation()}><button type="button" onClick={() => move(-1)} aria-label="Previous" className="border border-white/25 p-3"><ArrowLeft size={16}/></button><span className="text-[11px]">{open.index + 1} / {count}</span><button type="button" onClick={() => move(1)} aria-label="Next" className="border border-white/25 p-3"><ArrowRight size={16}/></button></div>
  </div>}
  </section>;
}
