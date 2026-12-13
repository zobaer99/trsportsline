"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import CartLines from "@/components/CartLines";
import CouponField from "@/components/CouponField";
import OrderTotals from "@/components/OrderTotals";
import PhoneInput from "@/components/PhoneInput";
import { composePhone, countries, countryName, isValidPhone, phoneHelp } from "@/lib/phone";
import { whatsappLink } from "@/lib/contact";
import { useShopStore, cartCount, cartTotal } from "@/lib/store";
import { money } from "@/lib/catalog";
import { apiBase, orderItems, useQuote, type PaymentMethod } from "@/lib/useQuote";
import { trackPixel, trackServerEvent } from "@/lib/fbPixel";

type Zone = { name: string; charge: number; country?: string | null; is_active?: boolean };
const fallbackZones: Zone[] = [{ name: "Inside Dhaka", charge: 3, country: "BD" }, { name: "Sub-Dhaka", charge: 4, country: "BD" }, { name: "Outside Dhaka", charge: 6, country: "BD" }];
const offlineMethods: PaymentMethod[] = [{ name: "Cash on Delivery", account: null, needs_reference: false }, { name: "bKash", account: null, needs_reference: true }, { name: "Nagad", account: null, needs_reference: true }];
/** A country's own zones win; zones without a country cover everywhere else. */
const zonesFor = (zones: Zone[], country: string) => { const own = zones.filter((zone) => zone.country === country); return own.length ? own : zones.filter((zone) => !zone.country); };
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
  const [zoneChoice, setZone] = useState("");
  const [zones, setZones] = useState(fallbackZones);
  const [country, setCountry] = useState("BD");
  const [phone, setPhone] = useState({ code: "BD", number: "" });
  const [help, setHelp] = useState<{ whatsapp: string; usPhone: string }>({ whatsapp: "", usPhone: "" });
  const [payment, setPayment] = useState("Cash on Delivery");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [advanceRule, setAdvanceRule] = useState(true);
  const available = zonesFor(zones, country);
  const zone = available.find((entry) => entry.name === zoneChoice)?.name || available[0]?.name || "";
  const { quote, error: quoteError, offline, loading } = useQuote(items, couponCode, zone, country);

  const hasCustom = items.some((item) => Boolean(item.name || item.number));
  const subtotal = quote?.subtotal ?? cartTotal(items);
  const discount = quote?.discount ?? 0;
  const delivery = quote?.delivery_charge ?? Number(available.find((entry) => entry.name === zone)?.charge ?? 0);
  const total = quote?.total ?? subtotal + delivery;
  const requiresAdvance = quote ? quote.requires_advance : hasCustom && advanceRule;
  const advance = requiresAdvance ? delivery : 0;
  const methods = quote?.payment_methods ?? offlineMethods.filter((method) => !requiresAdvance || method.needs_reference);
  const selected = methods.find((method) => method.name === payment) || methods[0];
  const abroad = country !== "BD";
  const isWallet = selected?.name === "bKash" || selected?.name === "Nagad";
  const chooseCountry = (next: string) => { setCountry(next); setZone(""); setPhone((current) => current.number ? current : { code: next, number: "" }); };

  useEffect(() => {
    fetch(`${apiBase()}/delivery-zones`).then((response) => response.ok ? response.json() : null).then((payload) => {
      const rows: Zone[] = payload?.data || payload;
      if (!Array.isArray(rows) || !rows.length) return;
      const next = rows.filter((row) => row.is_active !== false).map((row) => ({ ...row, charge: Number(row.charge) }));
      setZones(next);
      // Start on the United States when the store ships there.
      if (zonesFor(next, "US").length) chooseCountry("US");
    }).catch(() => {});
    fetch("/api/settings/storefront").then((response) => response.ok ? response.json() : null).then((settings) => {
      if (!settings) return;
      if (typeof settings.partial_advance_enabled === "boolean") setAdvanceRule(settings.partial_advance_enabled);
      setHelp({ whatsapp: settings.footer_whatsapp || "", usPhone: settings.footer_us_phone || "" });
    }).catch(() => {});
    // Keep the confirmation (and its one-time access code) through a page refresh.
    try { const saved = sessionStorage.getItem(CONFIRMATION_KEY); if (saved) setOrder(JSON.parse(saved)); } catch { /* Nothing to restore. */ }
  }, []);
  // A new bag means a new order, so drop the old confirmation.
  useEffect(() => { if (items.length) { setOrder(null); sessionStorage.removeItem(CONFIRMATION_KEY); } }, [items.length]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    if (!items.length) return setError("Your bag is empty.");
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) || "").trim();
    const number = composePhone(phone.code, phone.number);
    if (!isValidPhone(number)) return setError(phoneHelp);
    if (!zone || !selected) return setError(`We cannot take online orders for ${countryName(country)} yet. Please contact us.`);
    setBusy(true);
    try {
      const eventId = crypto.randomUUID();
      const eventData = { value: total, currency: "USD", content_type: "product", num_items: cartCount(items) };
      trackPixel("InitiateCheckout", eventData, eventId); void trackServerEvent("InitiateCheckout", eventId, { ph: number, fn: field("full_name") }, eventData);
      const response = await fetch(`${apiBase()}/orders`, {
        method: "POST", headers: { accept: "application/json", "content-type": "application/json" },
        body: JSON.stringify({ customer: { name: field("full_name"), phone: number, email: field("email") || null, country, state: field("state") || null, postal_code: field("postal_code") || null, district: field("district"), address: field("address") }, delivery_zone: zone, payment_method: selected.name, payment_reference: field("payment_reference") || null, coupon_code: couponCode || null, notes: field("notes") || null, items: orderItems(items) }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Order could not be submitted. Please retry or contact us on WhatsApp.");
      const placed: PlacedOrder = { ...result.data, order_number: result.order_number, guest_access_code: result.guest_access_code };
      trackPixel("Purchase", { ...eventData, order_id: placed.order_number }, placed.order_number); void trackServerEvent("Purchase", placed.order_number, { ph: number, fn: field("full_name") }, { ...eventData, order_id: placed.order_number });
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
              <label><span className="field-label">Country</span><select name="country" autoComplete="country" className="input" value={country} onChange={(event) => chooseCountry(event.target.value)}>{countries.map((entry) => <option key={entry.code} value={entry.code}>{entry.name}</option>)}</select></label>
              <label><span className="field-label">Delivery zone</span><select name="delivery_zone" className="input" value={zone} onChange={(event) => setZone(event.target.value)} disabled={!available.length}>{available.map((entry) => <option key={entry.name} value={entry.name}>{entry.name} — {money(Number(entry.charge))}</option>)}</select></label>
            </div>
            {!available.length && <p role="alert" className="notice">We cannot ship to {countryName(country)} from the website yet. Message us and we will arrange it.</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <PhoneInput code={phone.code} number={phone.number} onChange={(code, number) => setPhone({ code, number })}/>
              <label><span className="field-label">Email{abroad ? "" : " (optional)"}</span><input name="email" type="email" required={abroad} maxLength={255} autoComplete="email" className="input" placeholder="you@example.com"/></label>
            </div>
            <label><span className="field-label">{abroad ? "Street address" : "Full delivery address"}</span><textarea name="address" required maxLength={1000} rows={3} autoComplete="street-address" className="input resize-y" placeholder={abroad ? "Street, apartment or unit" : "House, road, area and nearby landmark"}/></label>
            <div className={`grid gap-4 ${abroad ? "sm:grid-cols-3" : ""}`}>
              <label><span className="field-label">{abroad ? "City" : "District / city"}</span><input name="district" required maxLength={80} autoComplete="address-level2" className="input" placeholder={country === "US" ? "e.g. New York" : abroad ? "City" : "e.g. Dhaka"}/></label>
              {abroad && <label><span className="field-label">{country === "US" ? "State" : "State / region"}</span><input name="state" required={country === "US"} maxLength={80} autoComplete="address-level1" className="input" placeholder={country === "US" ? "e.g. NY" : "Optional"}/></label>}
              {abroad && <label><span className="field-label">{country === "US" ? "ZIP code" : "Postal code"}</span><input name="postal_code" required={country === "US"} maxLength={20} autoComplete="postal-code" className="input" placeholder={country === "US" ? "10001" : "Optional"}/></label>}
            </div>
            <label><span className="field-label">Order note (optional)</span><textarea name="notes" maxLength={500} rows={2} className="input resize-y" placeholder="Best time to call, printing instructions…"/></label>
          </div>
        </section>
        <section className="border border-white/10 bg-[#111113] p-5 sm:p-7">
          <div className="mb-5 flex items-center justify-between"><h2 className="font-display text-2xl uppercase">02. Payment method</h2><span className="text-[9px] text-zinc-500">SAFE & SECURE</span></div>
          {requiresAdvance && <div className="notice mb-4"><strong className="text-lime">Custom print order:</strong> An advance of {money(advance)} (the delivery charge) is needed before we print. {abroad ? "Choose how you would like to pay it." : "Pay it by mobile wallet; the rest is payable on delivery."}</div>}
          <div className="grid gap-2">{methods.map((method) => <label key={method.name} className={`flex cursor-pointer items-center gap-3 border p-4 text-xs font-bold ${selected?.name === method.name ? "border-lime bg-lime/5" : "border-white/10"}`}><input type="radio" name="payment_method" value={method.name} checked={selected?.name === method.name} onChange={() => setPayment(method.name)} className="accent-lime"/><span className="flex-1">{method.name}</span><span className="text-[9px] font-normal text-zinc-400">{method.name === "Cash on Delivery" ? "Pay when it arrives" : method.name === "Pay by invoice" ? "We email you a payment link" : requiresAdvance ? `Advance ${money(advance)}` : "Pay now"}</span></label>)}</div>
          {selected?.name === "Pay by invoice" && <p className="mt-4 border border-white/10 bg-black/20 p-4 text-[11px] leading-5 text-zinc-300">Place the order now. We will email you a secure payment request for <strong className="text-lime">{money(requiresAdvance ? advance : total)}</strong> and start once it is paid.</p>}
          {selected?.needs_reference && <div className="mt-4 grid gap-3 border border-white/10 bg-black/20 p-4">
            <p className="whitespace-pre-line text-[11px] leading-5 text-zinc-300">{isWallet ? "Contact our team to confirm the BDT equivalent of " : "Send "}<strong className="text-lime">{money(requiresAdvance ? advance : total)}</strong>{isWallet ? ` before sending via ${selected.name}` : ` by ${selected.name}`}{selected.account ? ` to:\n${selected.account}` : " (number shared by our support team)"}{"\n"}Then enter the transaction ID below; our team verifies every payment.</p>
            <label><span className="field-label">{selected.name} transaction ID</span><input key={selected.name} name="payment_reference" required maxLength={80} className="input" placeholder="Transaction / confirmation number"/></label>
          </div>}
        </section>
        {(error || quoteError) && <p role="alert" className="border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-300">{error || quoteError}</p>}
        <button disabled={busy || loading || !zone || Boolean(quoteError || quote?.coupon_error)} className="button button-lime w-full disabled:opacity-50">{busy ? "Placing your order…" : requiresAdvance ? `Pay advance ${money(advance)} & place order` : `Place order · ${money(total)}`} <span>→</span></button>
        <p className="text-center text-[9px] leading-5 text-zinc-500">By placing your order, you agree to our delivery and returns policy. {(whatsappLink(help.whatsapp) || help.usPhone) && " Need help?"}{whatsappLink(help.whatsapp) && <> <a className="text-lime" href={whatsappLink(help.whatsapp)!}>WhatsApp us</a></>}{help.usPhone && <> · <a className="text-lime" href={`tel:${help.usPhone.replace(/[^\d+]/g, "")}`}>US: {help.usPhone}</a></>}</p>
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
        <p className="mt-4 text-sm text-zinc-400">Order <strong className="select-all text-white">{order.order_number}</strong> is with our team. We’ll confirm by phone on {order.phone}.{order.payment_method === "Pay by invoice" ? " Watch your email for the payment link." : order.payment_method !== "Cash on Delivery" && " Your payment is pending verification."}</p>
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
