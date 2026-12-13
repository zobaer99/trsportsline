"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import CartLines from "@/components/CartLines";
import CouponField from "@/components/CouponField";
import OrderTotals from "@/components/OrderTotals";
import { useShopStore, cartCount, cartTotal } from "@/lib/store";
import { money } from "@/lib/catalog";
import { apiBase, orderItems, useQuote } from "@/lib/useQuote";
import { trackPixel, trackServerEvent } from "@/lib/fbPixel";

const fallbackZones: Record<string, number> = { "Inside Dhaka": 3, "Sub-Dhaka": 4, "Outside Dhaka": 6 };
const CONFIRMATION_KEY = "tr-last-order";

type PlacedOrder = {
  order_number: string; guest_access_code?: string | null; payment_method: string; phone: string;
  subtotal: number; discount: number; delivery_charge: number; total: number; advance_payment: number;
  items: Array<{ product_name: string; kit: string; size: string; edition: string; custom_name?: string | null; custom_number?: string | null; quantity: number; line_total: number }>;
};

export default function CheckoutPage() {
  const items = useShopStore((state) => state.items);
  const couponCode = useShopStore((state) => state.couponCode);
  const clearCart = useShopStore((state) => state.clearCart);
  const hydrated = useShopStore((state) => state.hydrated);
  const [zone, setZone] = useState("Inside Dhaka");
  const [zones, setZones] = useState(fallbackZones);
  const [payment, setPayment] = useState("Cash on Delivery");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [advanceRule, setAdvanceRule] = useState(true);
  const [wallets, setWallets] = useState<{ bkash?: string; nagad?: string }>({});
  const { quote, error: quoteError, offline, loading } = useQuote(items, couponCode, zone);

  const hasCustom = items.some((item) => Boolean(item.name || item.number));
  const subtotal = quote?.subtotal ?? cartTotal(items);
  const discount = quote?.discount ?? 0;
  const delivery = quote?.delivery_charge ?? zones[zone] ?? 0;
  const total = quote?.total ?? subtotal + delivery;
  const requiresAdvance = quote ? quote.requires_advance : hasCustom && advanceRule;
  const advance = requiresAdvance ? delivery : 0;
  const methods = requiresAdvance ? ["bKash", "Nagad"] : ["Cash on Delivery", "bKash", "Nagad"];
  const walletNumber = payment === "bKash" ? wallets.bkash : wallets.nagad;

  useEffect(() => {
    fetch(`${apiBase()}/delivery-zones`).then((response) => response.ok ? response.json() : null).then((payload) => {
      const rows: Array<{ name: string; charge: number; is_active?: boolean }> = payload?.data || payload;
      if (!Array.isArray(rows) || !rows.length) return;
      const next = Object.fromEntries(rows.filter((row) => row.is_active !== false).map((row) => [row.name, Number(row.charge)]));
      if (!Object.keys(next).length) return;
      setZones(next);
      setZone((current) => current in next ? current : Object.keys(next)[0]);
    }).catch(() => {});
    fetch("/api/settings/storefront").then((response) => response.ok ? response.json() : null).then((settings) => {
      if (!settings) return;
      if (typeof settings.partial_advance_enabled === "boolean") setAdvanceRule(settings.partial_advance_enabled);
      setWallets({ bkash: settings.bkash_merchant_number || "", nagad: settings.nagad_merchant_number || "" });
    }).catch(() => {});
    // Keep the confirmation (and its one-time access code) through a page refresh.
    try { const saved = sessionStorage.getItem(CONFIRMATION_KEY); if (saved) setOrder(JSON.parse(saved)); } catch { /* Nothing to restore. */ }
  }, []);
  useEffect(() => { if (requiresAdvance && payment === "Cash on Delivery") setPayment("bKash"); }, [requiresAdvance, payment]);
  // A new bag means a new order, so drop the old confirmation.
  useEffect(() => { if (items.length) { setOrder(null); sessionStorage.removeItem(CONFIRMATION_KEY); } }, [items.length]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    if (!items.length) return setError("Your bag is empty.");
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) || "").trim();
    const phone = field("phone");
    if (!/^01[3-9]\d{8}$/.test(phone)) return setError("Enter a valid 11-digit Bangladesh mobile number.");
    setBusy(true);
    try {
      const eventId = crypto.randomUUID();
      const eventData = { value: total, currency: "USD", content_type: "product", num_items: cartCount(items) };
      trackPixel("InitiateCheckout", eventData, eventId); void trackServerEvent("InitiateCheckout", eventId, { ph: phone, fn: field("full_name") }, eventData);
      const response = await fetch(`${apiBase()}/orders`, {
        method: "POST", headers: { accept: "application/json", "content-type": "application/json" },
        body: JSON.stringify({ customer: { name: field("full_name"), phone, district: field("district"), address: field("address") }, delivery_zone: zone, payment_method: payment, payment_reference: field("payment_reference") || null, coupon_code: couponCode || null, notes: field("notes") || null, items: orderItems(items) }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Order could not be submitted. Please retry or contact us on WhatsApp.");
      const placed: PlacedOrder = { ...result.data, order_number: result.order_number, guest_access_code: result.guest_access_code };
      trackPixel("Purchase", { ...eventData, order_id: placed.order_number }, placed.order_number); void trackServerEvent("Purchase", placed.order_number, { ph: phone, fn: field("full_name") }, { ...eventData, order_id: placed.order_number });
      sessionStorage.setItem(CONFIRMATION_KEY, JSON.stringify(placed));
      setOrder(placed);
      clearCart();
      window.scrollTo({ top: 0 });
    } catch (cause) {
      setError(cause instanceof TypeError ? "Could not connect to the store. Check your internet and retry." : cause instanceof Error ? cause.message : "Something went wrong. Please retry.");
    } finally { setBusy(false); }
  };

  if (!hydrated) return <main className="container min-h-[60vh] py-14 text-xs text-zinc-500">Loading your bag…</main>;
  if (order && !items.length) return <Confirmation order={order}/>;
  if (!items.length) return <main className="container min-h-[60vh] py-16 text-center">
    <h1 className="display text-5xl">Your bag is empty.</h1>
    <p className="mt-3 text-xs text-zinc-400">Add a jersey before checking out.</p>
    <Link href="/category/all" className="button button-lime mt-6">Shop jerseys →</Link>
  </main>;

  return <main className="container min-h-[70vh] py-9 md:py-14">
    <div className="eyebrow"><Link href="/cart">Bag</Link> → Checkout → Confirmation</div>
    <h1 className="display mt-2 text-5xl">Checkout.</h1>
    <div className="checkout-grid mt-8">
      <form onSubmit={submit} className="grid gap-7">
        <section className="border border-white/10 bg-[#111113] p-5 sm:p-7">
          <div className="mb-5 flex items-center justify-between"><h2 className="font-display text-2xl uppercase">01. Delivery details</h2><span className="text-[9px] text-zinc-500">GUEST CHECKOUT</span></div>
          <div className="grid gap-4">
            <label><span className="field-label">Full name</span><input name="full_name" required maxLength={120} autoComplete="name" className="input" placeholder="Your full name"/></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label><span className="field-label">Mobile number</span><input name="phone" required inputMode="numeric" pattern="01[3-9][0-9]{8}" autoComplete="tel" className="input" placeholder="01XXXXXXXXX"/><span className="mt-1 block text-[9px] text-zinc-500">11 digits, e.g. 01712345678</span></label>
              <label><span className="field-label">Delivery zone</span><select name="delivery_zone" className="input" value={zone} onChange={(event) => setZone(event.target.value)}>{Object.entries(zones).map(([name, charge]) => <option key={name} value={name}>{name} — {money(charge)}</option>)}</select></label>
            </div>
            <label><span className="field-label">District / city</span><input name="district" required maxLength={80} autoComplete="address-level2" className="input" placeholder="e.g. Dhaka"/></label>
            <label><span className="field-label">Full delivery address</span><textarea name="address" required maxLength={1000} rows={3} autoComplete="street-address" className="input resize-y" placeholder="House, road, area and nearby landmark"/></label>
            <label><span className="field-label">Order note (optional)</span><textarea name="notes" maxLength={500} rows={2} className="input resize-y" placeholder="Best time to call, printing instructions…"/></label>
          </div>
        </section>
        <section className="border border-white/10 bg-[#111113] p-5 sm:p-7">
          <div className="mb-5 flex items-center justify-between"><h2 className="font-display text-2xl uppercase">02. Payment method</h2><span className="text-[9px] text-zinc-500">SAFE & SECURE</span></div>
          {requiresAdvance && <div className="notice mb-4"><strong className="text-lime">Custom print order:</strong> Pay the BDT equivalent of the delivery advance ({money(advance)}) via bKash or Nagad. The remaining balance is payable on delivery.</div>}
          <div className="grid gap-2">{methods.map((method) => <label key={method} className={`flex cursor-pointer items-center gap-3 border p-4 text-xs font-bold ${payment === method ? "border-lime bg-lime/5" : "border-white/10"}`}><input type="radio" name="payment_method" value={method} checked={payment === method} onChange={() => setPayment(method)} className="accent-lime"/><span className="flex-1">{method}</span><span className="text-[9px] font-normal text-zinc-400">{requiresAdvance ? `Advance ${money(advance)}` : method === "Cash on Delivery" ? "Pay when it arrives" : "Mobile wallet"}</span></label>)}</div>
          {payment !== "Cash on Delivery" && <div className="mt-4 grid gap-3 border border-white/10 bg-black/20 p-4">
            <p className="text-[11px] leading-5 text-zinc-300">Contact our team to confirm the BDT equivalent of <strong className="text-lime">{money(requiresAdvance ? advance : total)}</strong> before sending via {payment}{walletNumber ? ` to ${walletNumber}` : " (number shared by our support team)"}. Enter the transaction ID below; our team verifies every payment.</p>
            <label><span className="field-label">{payment} transaction ID</span><input name="payment_reference" required maxLength={80} className="input" placeholder="e.g. 8KJ4P2M7QX"/></label>
          </div>}
        </section>
        {(error || quoteError) && <p role="alert" className="border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-300">{error || quoteError}</p>}
        <button disabled={busy || loading || Boolean(quoteError || quote?.coupon_error)} className="button button-lime w-full disabled:opacity-50">{busy ? "Placing your order…" : requiresAdvance ? `Pay advance ${money(advance)} & place order` : `Place order · ${money(total)}`} <span>→</span></button>
        <p className="text-center text-[9px] leading-5 text-zinc-500">By placing your order, you agree to our delivery and returns policy. Need help? <a className="text-lime" href="https://wa.me/8801700000000">WhatsApp us.</a></p>
      </form>
      <aside className="checkout-summary grid gap-5">
        <div className="flex items-center justify-between"><h2 className="font-display text-2xl uppercase">Your order</h2><Link href="/cart" className="text-[10px] font-bold uppercase text-lime">Edit bag</Link></div>
        <CartLines quote={quote}/>
        <CouponField quote={quote}/>
        <OrderTotals subtotal={subtotal} discount={discount} delivery={delivery} total={total} advance={advance} zone={zone}/>
        {offline && <p className="text-[10px] text-zinc-500">Estimated total — we could not reach the store to confirm prices.</p>}
      </aside>
    </div>
  </main>;
}

function Confirmation({ order }: { order: PlacedOrder }) {
  return <main className="container min-h-[65vh] py-12">
    <div className="mx-auto max-w-xl border border-white/10 bg-[#141416] p-7 sm:p-10">
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lime text-2xl font-black text-black">✓</div>
        <div className="eyebrow mt-6">Order received</div>
        <h1 className="display mt-2 text-5xl">You’re in.</h1>
        <p className="mt-4 text-sm text-zinc-400">Order <strong className="select-all text-white">{order.order_number}</strong> is with our team. We’ll confirm by phone on {order.phone}.{order.payment_method !== "Cash on Delivery" && " Your mobile payment is pending verification."}</p>
      </div>
      <div className="my-6 grid gap-3 border-y border-white/10 py-5">{order.items.map((item, index) => <div key={index} className="flex justify-between gap-3 text-xs">
        <span><b>{item.product_name}</b> × {item.quantity}<span className="block text-[10px] text-zinc-500">{item.kit !== "home" ? `${item.kit} kit · ` : ""}{item.edition} · Size {item.size}{item.custom_name || item.custom_number ? ` · ${(item.custom_name || "").toUpperCase()} ${item.custom_number ? `#${item.custom_number}` : ""}` : ""}</span></span>
        <span>{money(item.line_total)}</span>
      </div>)}</div>
      <OrderTotals subtotal={order.subtotal} discount={order.discount} delivery={order.delivery_charge} total={order.total} advance={order.advance_payment}/>
      <p className="mt-3 text-[10px] text-zinc-500">Payment method: {order.payment_method}</p>
      {order.guest_access_code && <div className="mt-6 border border-white/10 bg-black/30 p-4 text-center">
        <div className="text-[10px] font-bold uppercase tracking-widest text-lime">Your guest account is ready</div>
        <p className="mt-2 text-xs leading-5 text-zinc-400">Save this access code. Use it with your phone number to view your orders or set a password.</p>
        <div className="mt-3 select-all font-mono text-2xl font-bold tracking-[.2em] text-white">{order.guest_access_code}</div>
        <Link href="/account" className="mt-3 inline-block text-xs font-bold text-lime underline">Open your customer account</Link>
      </div>}
      <div className="mt-7 flex flex-wrap justify-center gap-3"><Link href="/track-order" className="button button-lime">Track your order</Link><Link href="/category/all" className="button button-outline">Continue shopping</Link></div>
    </div>
  </main>;
}
