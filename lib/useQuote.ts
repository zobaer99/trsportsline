"use client";

import { useEffect, useState } from "react";
import type { CartItem } from "@/lib/store";

export const apiBase = () => (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api").replace(/\/$/, "");

export const orderItems = (items: CartItem[]) => items.map((item) => ({ product_slug: item.product.slug, kit: item.kit || "home", size: item.size, edition: item.edition, custom_name: item.name || null, custom_number: item.number || null, patches: item.patches, quantity: item.quantity }));

export type Quote = { lines: Array<{ unit_price: number; line_total: number }>; subtotal: number; discount: number; coupon_code: string | null; coupon_error: string | null; delivery_charge: number; total: number; advance: number; requires_advance: boolean; payment_methods?: PaymentMethod[] };
export type PaymentMethod = { name: string; account: string | null; needs_reference: boolean };

/** Asks the store for the real price of the bag. `offline` means only an estimate is possible. */
export function useQuote(items: CartItem[], coupon: string, zone?: string, country?: string) {
  const [state, setState] = useState<{ quote: Quote | null; error: string; offline: boolean; loading: boolean }>({ quote: null, error: "", offline: false, loading: false });
  const body = items.length ? JSON.stringify({ items: orderItems(items), coupon_code: coupon || null, delivery_zone: zone || null, country: country || null }) : "";

  useEffect(() => {
    if (!body) { setState({ quote: null, error: "", offline: false, loading: false }); return; }
    const controller = new AbortController();
    setState((current) => ({ ...current, loading: true }));
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`${apiBase()}/orders/quote`, { method: "POST", headers: { accept: "application/json", "content-type": "application/json" }, body, signal: controller.signal });
        const result = await response.json().catch(() => ({}));
        if (response.ok) setState({ quote: result.data, error: "", offline: false, loading: false });
        else if (response.status === 422) setState({ quote: null, error: result.message || "Please check your bag.", offline: false, loading: false });
        else setState({ quote: null, error: "", offline: true, loading: false });
      } catch { if (!controller.signal.aborted) setState({ quote: null, error: "", offline: true, loading: false }); }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [body]);

  return state;
}
