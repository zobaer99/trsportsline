"use client";

import { useState } from "react";
import { useShopStore } from "@/lib/store";
import { money } from "@/lib/catalog";
import type { Quote } from "@/lib/useQuote";

export default function CouponField({ quote }: { quote: Quote | null }) {
  const couponCode = useShopStore((state) => state.couponCode);
  const setCouponCode = useShopStore((state) => state.setCouponCode);
  const [draft, setDraft] = useState("");
  const apply = () => { if (draft.trim()) { setCouponCode(draft.trim().toUpperCase()); setDraft(""); } };

  return <div>
    {couponCode ? <div className="flex items-center justify-between gap-3 border border-white/10 px-3 py-3 text-xs">
      <span><b className="text-lime">{couponCode}</b>{quote?.discount ? ` · you save ${money(quote.discount)}` : ""}</span>
      <button type="button" onClick={() => setCouponCode("")} className="text-[10px] font-bold uppercase text-zinc-400 underline">Remove</button>
    </div> : <div className="flex gap-2">
      <input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); apply(); } }} className="input py-2 text-xs uppercase" placeholder="Coupon code" aria-label="Coupon code" maxLength={50}/>
      <button type="button" onClick={apply} className="button button-outline">Apply</button>
    </div>}
    {quote?.coupon_error && <p role="alert" className="mt-2 text-[11px] text-red-300">{quote.coupon_error}</p>}
  </div>;
}
