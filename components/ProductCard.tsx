import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import JerseyBack from "@/components/JerseyBack";
import type { Product } from "@/lib/catalog";
import { isGear, money } from "@/lib/catalog";

export default function ProductCard({ product }: { product: Product }) {
  const flip = !isGear(product);
  const home = product.kits[0];
  return <article className="product-card group"><Link href={`/product/${product.slug}`}>
    <div className="product-image">
      {flip ? <div className="product-flip">
        <div className="product-side product-front"><img src={product.image} alt={`${product.name} front`} loading="lazy"/></div>
        <div className="product-side product-back">{home.back ? <img src={home.back} alt={`${product.name} back`} loading="lazy"/> : <JerseyBack color={home.color} accent={home.accent} className="h-[82%] max-w-[88%] drop-shadow-[0_20px_20px_rgba(0,0,0,.45)]" label={`${product.name} back design`}/>}</div>
      </div> : <img src={product.image} alt={product.name} loading="lazy"/>}
      {product.badge && <span className="badge">{product.badge}</span>}
      {product.stock === 0 && <span className="absolute right-3 top-3 z-10 bg-black/80 px-2 py-1 text-[9px] font-black uppercase text-white">Sold out</span>}
      <span className="absolute bottom-3 right-3 z-10 grid h-9 w-9 translate-y-2 place-items-center rounded-full bg-lime text-black opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100"><ArrowUpRight size={16}/></span>
      {flip && <span className="absolute bottom-4 left-3 z-10 text-[8px] font-bold uppercase tracking-widest text-white opacity-0 transition group-hover:opacity-100">↻ Front / Back</span>}
    </div>
    <div className="product-meta">
      <div className="min-w-0"><div className="product-name">{product.name}</div><div className="product-sub">{product.club}{product.reviewCount ? <span className="ml-2 text-amber-300">★ {product.ratingValue?.toFixed(1)} <span className="text-zinc-500">({product.reviewCount})</span></span> : null}</div>{product.kits.length > 1 && <div className="product-sub">{product.kits.map((kit) => kit.label).join(" · ")}</div>}</div>
      <div className="text-right"><div className="product-price">{money(product.price)}</div>{product.oldPrice && <div className="text-[10px] text-zinc-500 line-through">{money(product.oldPrice)}</div>}</div>
    </div>
  </Link></article>;
}
