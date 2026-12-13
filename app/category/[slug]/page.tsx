import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import CategoryPills from "@/components/CategoryPills";
import { fallbackCategories, getCatalogProducts, getCategories } from "@/lib/catalog";

const all = { slug: "all", name: "All Jerseys", description: "Every football and cricket jersey, team kit and sports gear item from TR Sports Line." };

async function findCategory(slug: string) {
  if (slug === "all") return all;
  return (await getCategories()).find((category) => category.slug === slug);
}

export function generateStaticParams() { return ["all", ...fallbackCategories.map((category) => category.slug)].map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const category = await findCategory((await params).slug);
  if (!category) return { title: "Category not found" };
  const description = category.description || `${category.name} from TR Sports Line.`;
  return { title: category.name, description, openGraph: { title: `${category.name} | TR Sports Line`, description } };
}
export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const category = await findCategory(slug); if (!category) notFound();
  const name = category.name.toLowerCase();
  const items = (await getCatalogProducts()).filter((product) => slug === "all" || product.category.toLowerCase() === name || (slug === "player-edition" && product.edition === "Player Edition") || (slug === "fan-edition" && product.edition === "Fan Edition"));
  return <main className="container min-h-[65vh] py-10 md:py-16"><div className="eyebrow">The TR lineup</div><h1 className="display mt-3 text-5xl md:text-7xl">{category.name}</h1><p className="mt-4 max-w-lg text-xs leading-6 text-zinc-400">{category.description}</p><div className="mt-7"><CategoryPills active={slug}/></div>{items.length ? <div className="product-grid mt-8">{items.map((product) => <ProductCard key={product.slug} product={product}/>)}</div> : <div className="mt-10 border border-white/10 bg-[#121214] p-8 text-center text-sm text-zinc-400">This collection is being refreshed. Check back shortly.</div>}</main>;
}
