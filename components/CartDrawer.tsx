"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import CartLines from "@/components/CartLines";
import { useShopStore, useLoadSavedCart, cartCount, cartTotal } from "@/lib/store";
import { money } from "@/lib/catalog";

export default function CartDrawer() {
  useLoadSavedCart();
  const items = useShopStore((state) => state.items);
  const cartOpen = useShopStore((state) => state.cartOpen);
  const setCartOpen = useShopStore((state) => state.setCartOpen);
  const close = () => setCartOpen(false);

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setCartOpen(false); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;
  return <>
    <div className="overlay" onClick={close}/>
    <aside className="drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="drawer-head"><div><div className="eyebrow">Your selection</div><h2 className="m-0 mt-1 font-display text-2xl uppercase">Bag ({cartCount(items)})</h2></div><button onClick={close} aria-label="Close cart"><X/></button></div>
      <div className="drawer-body">{items.length === 0 ? <div className="grid h-full place-items-center text-center"><div><div className="font-display text-3xl uppercase">Your bag is empty</div><p className="mt-2 text-xs text-zinc-400">Find your next match-day essential.</p><Link href="/category/all" onClick={close} className="button button-lime mt-5">Shop jerseys</Link></div></div> : <CartLines onNavigate={close}/>}</div>
      {items.length > 0 && <div className="drawer-foot">
        <div className="flex justify-between text-sm"><span>Subtotal</span><b>{money(cartTotal(items))}</b></div>
        <p className="my-3 text-[10px] text-zinc-400">Delivery charge and coupons are added at checkout.</p>
        <Button asChild variant="lime" size="lg" className="w-full"><Link href="/checkout" onClick={close}>Go to checkout <span>→</span></Link></Button>
        <div className="mt-3 flex justify-between text-[10px] font-bold uppercase text-zinc-400"><Link href="/cart" onClick={close} className="py-2 hover:text-lime">View full bag</Link><button className="py-2 uppercase hover:text-lime" onClick={close}>Continue shopping</button></div>
      </div>}
    </aside>
  </>;
}
