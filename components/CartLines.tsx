"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { money, kitLabels } from "@/lib/catalog";
import { cartImage, MAX_QUANTITY, useShopStore, type CartItem } from "@/lib/store";
import type { Quote } from "@/lib/useQuote";

const itemDetails = (item: CartItem) => [
  (item.product.kits?.length || 0) > 1 ? `${kitLabels[item.kit || "home"]} kit` : "",
  item.edition, `Size ${item.size}`,
].filter(Boolean).join(" · ");

export default function CartLines({ quote, onNavigate }: { quote?: Quote | null; onNavigate?: () => void }) {
  const items = useShopStore((state) => state.items);
  const removeItem = useShopStore((state) => state.removeItem);
  const updateQuantity = useShopStore((state) => state.updateQuantity);

  return <div className="grid gap-5">{items.map((item, index) => {
    const line = quote?.lines.length === items.length ? quote.lines[index].line_total : item.unitPrice * item.quantity;
    return <div key={item.id} className="flex gap-4 border-b border-white/10 pb-5 last:border-0">
      <Link href={`/product/${item.product.slug}`} onClick={onNavigate} className="shrink-0"><img src={cartImage(item)} alt="" className="h-24 w-20 object-cover"/></Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link href={`/product/${item.product.slug}`} onClick={onNavigate} className="text-xs font-bold leading-5">{item.product.name}</Link>
            <div className="mt-1 text-[10px] text-zinc-400">{itemDetails(item)}</div>
            {(item.name || item.number) && <div className="text-[10px] text-zinc-400">Print: {item.name?.toUpperCase()} {item.number && `#${item.number}`}</div>}
            {item.patches.length > 0 && <div className="text-[10px] text-zinc-400">Patches: {item.patches.join(", ")}</div>}
          </div>
          <button type="button" aria-label={`Remove ${item.product.name}`} onClick={() => removeItem(item.id)} className="text-zinc-500 hover:text-red-400"><Trash2 size={15}/></button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex h-8 items-center border border-white/15">
            <button type="button" className="px-2 disabled:opacity-30" disabled={item.quantity <= 1} onClick={() => updateQuantity(item.id, item.quantity - 1)} aria-label="Decrease quantity"><Minus size={12}/></button>
            <span className="min-w-[24px] text-center text-[11px]">{item.quantity}</span>
            <button type="button" className="px-2 disabled:opacity-30" disabled={item.quantity >= MAX_QUANTITY} onClick={() => updateQuantity(item.id, item.quantity + 1)} aria-label="Increase quantity"><Plus size={12}/></button>
          </div>
          <b className="text-xs">{money(line)}</b>
        </div>
      </div>
    </div>;
  })}</div>;
}
