import Link from "next/link";
import { getCategories } from "@/lib/catalog";

/** Categories are managed in the admin; hidden ones never reach this list. */
export default async function CategoryPills({ active = "all" }: { active?: string }) {
  const categories = [{ slug: "all", name: "All kits" }, ...await getCategories()];
  return <div className="category-scroll">{categories.map(({ slug, name }) => <Link key={slug} href={`/category/${slug}`} className={`pill ${slug === active ? "active" : "hover:border-lime hover:text-lime"}`}>{name}</Link>)}</div>;
}
