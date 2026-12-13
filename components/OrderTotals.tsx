import { money } from "@/lib/catalog";

type Props = { subtotal: number; discount?: number; delivery: number | null; total: number; advance?: number; zone?: string };

export default function OrderTotals({ subtotal, discount = 0, delivery, total, advance = 0, zone }: Props) {
  return <div className="grid gap-3 text-xs">
    <div className="flex justify-between text-zinc-400"><span>Subtotal</span><span>{money(subtotal)}</span></div>
    {discount > 0 && <div className="flex justify-between text-lime"><span>Coupon discount</span><span>−{money(discount)}</span></div>}
    <div className="flex justify-between text-zinc-400"><span>Delivery{zone ? ` · ${zone}` : ""}</span><span>{delivery === null ? "At checkout" : money(delivery)}</span></div>
    <div className="flex justify-between border-t border-white/10 pt-4 text-sm font-extrabold"><span>Total</span><span>{money(total)}</span></div>
    {advance > 0 && <div className="flex justify-between text-[10px] text-lime"><span>Due now · delivery advance</span><span>{money(advance)}</span></div>}
  </div>;
}
