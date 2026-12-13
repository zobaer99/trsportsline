"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import CartLines from "@/components/CartLines";
import CouponField from "@/components/CouponField";
import OrderTotals from "@/components/OrderTotals";
import { useShopStore, cartCount, cartTotal } from "@/lib/store";
import { useQuote } from "@/lib/useQuote";

export default function CartPage() {
  const items = useShopStore((state) => state.items);
  const couponCode = useShopStore((state) => state.couponCode);
  const hydrated = useShopStore((state) => state.hydrated);
  const { quote, error } = useQuote(items, couponCode);
  const subtotal = quote?.subtotal ?? cartTotal(items);

  if (!hydrated) return <main className="container min-h-[60vh] py-14 text-xs text-zinc-500">Loading your bag…</main>;
  return <main className="container min-h-[70vh] py-9 md:py-14">
    <div className="eyebrow">Your selection</div>
    <h1 className="display mt-2 text-5xl">Your bag ({cartCount(items)}).</h1>
    {items.length === 0 ? <div className="mt-8 border border-white/10 bg-[#111113] p-10 text-center">
      <p className="font-display text-3xl uppercase">Your bag is empty</p>
      <Link href="/category/all" className="button button-lime mt-5">Shop jerseys <ArrowRight size={14}/></Link>
    </div> : <div className="checkout-grid mt-8">
      <section className="border border-white/10 bg-[#111113] p-5 sm:p-7">
        {error && <p role="alert" className="mb-4 border border-red-500/30 p-3 text-xs text-red-300">{error}</p>}
        <CartLines quote={quote}/>
        <Link href="/category/all" className="mt-5 inline-block text-[10px] font-bold uppercase text-lime">← Continue shopping</Link>
      </section>
      <aside className="checkout-summary grid gap-5">
        <h2 className="font-display text-2xl uppercase">Summary</h2>
        <CouponField quote={quote}/>
        <OrderTotals subtotal={subtotal} discount={quote?.discount} delivery={null} total={subtotal - (quote?.discount || 0)}/>
        {error ? <span className="button button-lime w-full opacity-50">Fix your bag to continue</span> : <Link href="/checkout" className="button button-lime w-full">Checkout <ArrowRight size={14}/></Link>}
      </aside>
    </div>}
  </main>;
}
