"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, Ruler, ShieldCheck, Truck } from "lucide-react";
import JerseyBack from "@/components/JerseyBack";
import type { KitKey, Product, StoreSection, StorefrontSettings } from "@/lib/catalog";
import { ALL_SIZES, isGear, money } from "@/lib/catalog";
import { MAX_QUANTITY, useShopStore, type Customization } from "@/lib/store";
import { trackPixel, trackServerEvent } from "@/lib/fbPixel";

const badges = ["Champions League", "Premier League", "World Cup"];

type View = { id: string; label: string; url?: string };

export default function JerseyCustomizer({ product, pageSettings, pageSection }: { product: Product; pageSettings?: StorefrontSettings; pageSection?: StoreSection }) {
  const router = useRouter();
  const gear = isGear(product);
  const soldOut = product.stock === 0;
  const defaultSize = product.sizes.includes("L") ? "L" : product.sizes[0] || "L";
  const hydrated = useShopStore((state) => state.hydrated);
  const setCustomization = useShopStore((state) => state.setCustomization);
  const addItem = useShopStore((state) => state.addItem);
  const [customization, setLocal] = useState<Customization>({ edition: product.edition, size: defaultSize, name: "", number: "", patches: [] });
  const [kitKey, setKitKey] = useState<KitKey>("home");
  const [viewId, setViewId] = useState("front");
  const [quantity, setQuantity] = useState(1);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [fees, setFees] = useState({ customization_fee: 3, edition_surcharge: 5, patch_fee: 2 });
  const [showSizes, setShowSizes] = useState(false);
  const [added, setAdded] = useState(false);

  const kit = product.kits.find((entry) => entry.key === kitKey) || product.kits[0];
  const hasPrint = Boolean(customization.name || customization.number);
  const views: View[] = gear
    ? [{ id: "front", label: "Photo", url: product.image }, ...product.gallery.map((url, index) => ({ id: `photo-${index}`, label: `Photo ${index + 2}`, url }))]
    : [
      { id: "front", label: "Front", url: kit.front },
      { id: "back", label: "Back", url: kit.back },
      // With a real back photo, the typed name and number need their own preview.
      ...(kit.back && hasPrint ? [{ id: "print", label: "Your print" }] : []),
      ...product.gallery.map((url, index) => ({ id: `photo-${index}`, label: `Photo ${index + 1}`, url })),
    ];
  const viewIndex = Math.max(0, views.findIndex((entry) => entry.id === viewId));
  const view = views[viewIndex];
  const step = (direction: number) => setViewId(views[(viewIndex + direction + views.length) % views.length].id);

  const set = (change: Partial<Customization>) => { const next = { ...customization, ...change }; setLocal(next); setCustomization(product.slug, next); };
  const setPrint = (change: Partial<Customization>) => { set(change); setViewId(kit.back ? "print" : "back"); };

  useEffect(() => {
    if (!hydrated) return;
    const saved = useShopStore.getState().customizations[product.slug];
    if (saved) setLocal({ ...saved, size: product.sizes.includes(saved.size) ? saved.size : defaultSize });
  }, [hydrated, product.slug]);
  useEffect(() => { fetch("/api/settings/storefront").then((response) => response.ok ? response.json() : null).then((settings) => settings && setFees({ customization_fee: Number(settings.customization_fee ?? 3), edition_surcharge: Number(settings.edition_surcharge ?? 5), patch_fee: Number(settings.patch_fee ?? 2) })).catch(() => {}); }, []);
  useEffect(() => { trackPixel("ViewContent", { content_name: product.name, content_ids: [product.slug], content_type: "product", value: product.price, currency: "USD" }); }, [product.name, product.price, product.slug]);

  const edition = gear ? product.edition : customization.edition;
  const name = gear ? "" : customization.name.trim();
  const number = gear ? "" : customization.number;
  const patches = gear ? [] : customization.patches;
  const base = product.price + (edition === product.edition ? 0 : edition === "Player Edition" ? fees.edition_surcharge : -fees.edition_surcharge);
  const unit = Math.max(0, base + (name || number ? fees.customization_fee : 0) + patches.length * fees.patch_fee);
  const maxQuantity = Math.min(MAX_QUANTITY, product.stock ?? MAX_QUANTITY);

  const add = (goCheckout = false) => {
    addItem({ product, kit: kit.key, size: customization.size, edition, name: name || undefined, number: number || undefined, patches, unitPrice: unit, quantity });
    const eventId = crypto.randomUUID(); const content = { content_name: product.name, content_ids: [product.slug], content_type: "product", value: unit * quantity, currency: "USD" };
    trackPixel("AddToCart", content, eventId); void trackServerEvent("AddToCart", eventId, {}, content);
    setAdded(true); window.setTimeout(() => setAdded(false), 1600);
    if (goCheckout) { useShopStore.getState().setCartOpen(false); router.push("/checkout"); }
  };

  const picture = (entry: View, className: string) => entry.url
    ? <img src={entry.url} alt={`${product.name} ${entry.label.toLowerCase()}`} className={`${className} object-contain`}/>
    : <JerseyBack color={kit.color} accent={kit.accent} name={name || undefined} number={number || undefined} className={className} label={`${product.name} ${entry.label.toLowerCase()} design preview`}/>;

  return <>
    <div className="container customizer-layout py-9 md:py-14">
      <div className="preview-column">
        <div className="preview-panel" onTouchStart={(event) => setTouchStart(event.touches[0]?.clientX ?? null)} onTouchEnd={(event) => { const end = event.changedTouches[0]?.clientX; if (touchStart !== null && end !== undefined && Math.abs(end - touchStart) > 36) step(end < touchStart ? 1 : -1); setTouchStart(null); }}>
          {pageSection?.image_url && <img src={pageSection.image_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-15"/>}
          <div className="preview-stage">{picture(view, "h-full w-full drop-shadow-[0_30px_34px_rgba(0,0,0,.48)]")}</div>
          <span className="absolute left-4 top-4 z-10 bg-black/60 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-[#ccff00]">{product.kits.length > 1 ? `${kit.label} · ` : ""}{view.label}{!view.url ? " design preview" : ""}</span>
        </div>
        {views.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto">{views.map((entry) => <button key={entry.id} type="button" onClick={() => setViewId(entry.id)} aria-label={`View ${entry.label}`} aria-pressed={entry.id === view.id} className={`w-[72px] shrink-0 border p-1 text-[9px] font-bold ${entry.id === view.id ? "border-lime" : "border-white/15"}`}><span className="block h-16 overflow-hidden bg-[#202023]">{picture(entry, "h-full w-full")}</span><span className="mt-1 block truncate">{entry.label}</span></button>)}</div>}
      </div>
      <div className="customizer-controls">
        <div className="eyebrow">{pageSection?.title || pageSettings?.product_page_badge || product.club}</div>
        <h1 className="display mt-3 text-4xl md:text-5xl">{product.name}</h1>
        <div className="mt-5 flex flex-wrap items-center gap-3"><span className="text-2xl font-extrabold">{money(unit)}</span>{product.oldPrice && <span className="text-xs text-zinc-500 line-through">{money(product.oldPrice)}</span>}{product.badge && <span className="border border-white/15 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-lime">{product.badge}</span>}</div>
        <p className="mt-4 text-xs leading-6 text-zinc-400">{product.description}</p>
        {pageSection?.subtitle && <p className="mt-2 text-[11px] leading-5 text-zinc-500">{pageSection.subtitle}</p>}
        {soldOut ? <p className="notice mt-4">This jersey is sold out right now.</p> : product.stock !== undefined && product.stock <= 5 && <p className="mt-3 text-[11px] font-bold text-lime">Only {product.stock} left in stock</p>}

        {product.kits.length > 1 && <div className="mt-7 border-t border-white/10 pt-6"><div className="field-label">Choose kit <span className="text-lime">{kit.label}</span></div><div className="flex flex-wrap gap-2">{product.kits.map((entry) => <button key={entry.key} type="button" onClick={() => { setKitKey(entry.key); setViewId("front"); }} aria-pressed={entry.key === kit.key} className={`flex items-center gap-2 border p-2 pr-4 text-xs font-bold ${entry.key === kit.key ? "border-lime bg-lime/5" : "border-white/10"}`}><img src={entry.front} alt="" className="h-12 w-10 object-cover"/>{entry.label}</button>)}</div></div>}

        {!gear && <div className="mt-7 border-t border-white/10 pt-6"><div className="mb-3 flex items-center justify-between"><span className="field-label mb-0">Choose your fit</span><span className="text-[10px] text-zinc-500">Player fit runs slim</span></div><div className="grid grid-cols-2 gap-2">{(["Fan Edition", "Player Edition"] as const).map((option) => <button key={option} type="button" onClick={() => set({ edition: option })} className={`border p-3 text-left transition ${edition === option ? "border-lime bg-lime/5" : "border-white/10 hover:border-white/40"}`}><span className="flex items-center justify-between text-xs font-bold">{option}{edition === option && <Check size={14} className="text-lime"/>}</span><span className="mt-1 block text-[9px] text-zinc-500">{option === "Fan Edition" ? "Regular fit · Everyday comfort" : "Slim fit · Micro-mesh performance"}</span></button>)}</div></div>}

        <div className="mt-6"><div className="mb-3 flex items-center justify-between"><span className="field-label mb-0">Select size <span className="text-lime">{customization.size}</span></span><button type="button" onClick={() => setShowSizes(true)} className="inline-flex items-center gap-1 text-[10px] text-zinc-300 underline underline-offset-4"><Ruler size={12}/> Size chart</button></div><div className="flex flex-wrap gap-2">{ALL_SIZES.map((size) => <button key={size} type="button" disabled={!product.sizes.includes(size)} onClick={() => set({ size })} className={`size-btn disabled:cursor-not-allowed disabled:line-through disabled:opacity-30 ${customization.size === size ? "selected" : ""}`}>{size}</button>)}</div></div>

        {!gear && <>
        <div className="mt-7 border-t border-white/10 pt-6"><div className="mb-3 flex items-center justify-between"><span className="field-label mb-0">Make it yours</span><span className="text-[10px] text-zinc-500">+{money(fees.customization_fee)}</span></div><div className="grid grid-cols-[1fr_100px] gap-2"><input maxLength={14} value={customization.name} onChange={(event) => setPrint({ name: event.target.value.replace(/[^a-zA-Z ]/g, "") })} className="input uppercase" placeholder="NAME ON BACK" aria-label="Custom name"/><input maxLength={2} inputMode="numeric" value={customization.number} onChange={(event) => setPrint({ number: event.target.value.replace(/\D/g, "") })} className="input text-center" placeholder="10" aria-label="Squad number"/></div><p className="mt-2 text-[9px] text-zinc-500">Names and numbers are heat-pressed to order.</p></div>
        <div className="mt-6 border-t border-white/10 pt-6"><div className="mb-3 flex items-center justify-between"><label className="field-label mb-0">Sleeve patches</label><span className="text-[10px] text-zinc-500">+{money(fees.patch_fee)} each</span></div><div className="grid gap-2">{badges.map((badge) => <label key={badge} className="flex cursor-pointer items-center gap-3 border border-white/10 px-3 py-3 text-[11px] hover:border-white/30"><input type="checkbox" checked={customization.patches.includes(badge)} onChange={(e) => set({ patches: e.target.checked ? [...customization.patches, badge] : customization.patches.filter((value) => value !== badge) })} className="accent-lime"/><span className="flex-1">{badge}</span><span className="text-zinc-500">{money(fees.patch_fee)}</span></label>)}</div></div>
        </>}

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5"><span className="field-label mb-0">Quantity</span><div className="flex h-10 items-center border border-white/15"><button type="button" className="px-3 disabled:opacity-30" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)} aria-label="Decrease quantity"><Minus size={13}/></button><span className="min-w-[32px] text-center text-xs font-bold">{quantity}</span><button type="button" className="px-3 disabled:opacity-30" disabled={quantity >= maxQuantity} onClick={() => setQuantity(quantity + 1)} aria-label="Increase quantity"><Plus size={13}/></button></div></div>
        <div className="mt-6 hidden gap-2 md:flex"><button type="button" disabled={soldOut} onClick={() => add(false)} className="button button-lime flex-1 disabled:opacity-40">{soldOut ? "Sold out" : added ? "Added to bag ✓" : `Add to cart · ${money(unit * quantity)}`}</button><button type="button" disabled={soldOut} onClick={() => add(true)} className="button button-outline flex-1 disabled:opacity-40">Order now</button></div>
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 text-[9px] text-zinc-400"><div className="flex items-center gap-2"><Truck size={14} className="text-lime"/> {String(pageSettings?.product_page_delivery_note || "Delivery in 2–4 days")}</div><div className="flex items-center gap-2"><ShieldCheck size={14} className="text-lime"/> Secure checkout</div></div>
      </div>
    </div>
    <div className="mobile-cta"><div className="mr-1 min-w-[78px]"><div className="text-[9px] text-zinc-400">LIVE PRICE</div><strong className="text-sm">{money(unit * quantity)}</strong></div><button type="button" disabled={soldOut} onClick={() => add(false)} className="button button-outline disabled:opacity-40">{added ? "Added ✓" : "Add to cart"}</button><button type="button" disabled={soldOut} onClick={() => add(true)} className="button button-lime disabled:opacity-40">{soldOut ? "Sold out" : "Order now"}</button></div>
    {showSizes && <div className="overlay z-[90] grid place-items-center p-4" onClick={() => setShowSizes(false)}><div role="dialog" aria-modal="true" aria-label="Size chart" onClick={(e) => e.stopPropagation()} className="w-full max-w-[560px] border border-white/10 bg-[#161618] p-5 sm:p-7"><div className="flex items-start justify-between"><div><div className="eyebrow">Find your fit</div><h2 className="display mt-2 text-3xl">Size guide</h2></div><button aria-label="Close size chart" onClick={() => setShowSizes(false)} className="text-xl">×</button></div><p className="mt-3 text-xs leading-5 text-zinc-400">{String(pageSettings?.product_page_size_note || "Measurements are garment measurements in inches. For a relaxed fit, size up.")}</p><div className="mt-5 overflow-x-auto"><table className="w-full text-left text-[11px]"><thead><tr className="border-b border-white/10 text-zinc-400">{["Size", "Chest", "Length", "Shoulder"].map((head) => <th key={head} className="py-3 pr-3">{head}</th>)}</tr></thead><tbody>{[["S","36","27","16"],["M","38","28","17"],["L","40","29","18"],["XL","42","30","19"],["XXL","44","31","20"]].map((row) => <tr key={row[0]} className="border-b border-white/5">{row.map((item, index) => <td key={index} className="py-3 pr-3">{item}{index > 0 && '"'}</td>)}</tr>)}</tbody></table></div><button onClick={() => setShowSizes(false)} className="button button-lime mt-5 w-full">Got it</button></div></div>}
  </>;
}
