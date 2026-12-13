import { fallbackGallery } from "@/lib/gallery";
export type KitKey = "home" | "away" | "third";
export type Kit = { key: KitKey; label: string; front: string; back?: string; color: string; accent: string };
export type Product = { slug: string; name: string; club: string; category: string; price: number; oldPrice?: number; image: string; kits: Kit[]; gallery: string[]; sizes: string[]; stock?: number; badge?: string; edition: "Fan Edition" | "Player Edition"; description: string; metaTitle?: string; metaDescription?: string; ratingValue?: number; reviewCount?: number };

export const ALL_SIZES = ["S", "M", "L", "XL", "XXL"];
export const kitLabels: Record<KitKey, string> = { home: "Home", away: "Away", third: "Third" };
export const isGear = (product: Pick<Product, "category">) => product.category.toLowerCase().includes("gear");

type SampleProduct = Omit<Product, "kits" | "gallery" | "sizes"> & { color: string; accent: string };
const samples: SampleProduct[] = [
  { slug: "custom-team-kit", name: "Custom Team Performance Kit", club: "Made for your squad", category: "Custom Team Jerseys", price: 18, oldPrice: 24, image: "/products/custom-team-kit.webp", badge: "FROM $18", edition: "Fan Edition", description: "Your colors, your crest, your team. Custom performance jerseys start at $18 per piece for team orders.", color: "#14213d", accent: "#d4a84b" },
  { slug: "legacy-cross-kit", name: "TR Legacy Cross Jersey", club: "TR Football Club", category: "Retro Classics", price: 24, oldPrice: 29, image: "/products/legacy-cross-kit.webp", badge: "TR SIGNATURE", edition: "Fan Edition", description: "A crisp heritage look with a comfortable fan fit, made for the stands and the street.", color: "#f2f0ec", accent: "#b3123f" },
  { slug: "blue-heritage-kit", name: "TR Blue Heritage Jersey", club: "TR Football Club", category: "Player Edition", price: 28, image: "/products/blue-heritage-kit.webp", badge: "NEW DROP", edition: "Player Edition", description: "A vivid blue player fit with lightweight, breathable performance fabric.", color: "#56c2ee", accent: "#14245a" },
  { slug: "midnight-performance-kit", name: "TR Midnight Performance Jersey", club: "TR Cricket Club", category: "Fan Edition", price: 26, image: "/products/midnight-performance-kit.webp", badge: "MATCH READY", edition: "Fan Edition", description: "Deep teal performance fabric and an easy regular fit for training or match day.", color: "#10393f", accent: "#f2f2f2" },
];

export const products: Product[] = samples.map(({ color, accent, ...product }) => ({ ...product, kits: [{ key: "home", label: "Home", front: product.image, color, accent }], gallery: [], sizes: ALL_SIZES }));

export const getProduct = (slug: string) => products.find((product) => product.slug === slug);
export const money = (amount: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }).format(amount);

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function normalizeProduct(input: Record<string, unknown>): Product {
  const image = text(input.image_url) || text(input.image);
  const color = text(input.kit_color) || "#14213d";
  const accent = text(input.kit_accent) || "#d4a84b";
  const extraKits = (Array.isArray(input.kits) ? (input.kits as Array<Record<string, unknown>>) : [])
    .filter((kit) => (kit?.key === "away" || kit?.key === "third") && text(kit.image_url))
    .map((kit): Kit => ({ key: kit.key as KitKey, label: kitLabels[kit.key as KitKey], front: text(kit.image_url), back: text(kit.back_image_url) || undefined, color: text(kit.color) || color, accent: text(kit.accent) || accent }))
    .sort((a) => (a.key === "away" ? -1 : 1));
  const sizes = (input.variants as { sizes?: unknown } | null)?.sizes;
  return {
    slug: String(input.slug || ""), name: String(input.name || ""), club: String(input.club || ""), category: String(input.category || "Fan Edition"),
    price: Number(input.price || 0), oldPrice: input.compare_at_price ? Number(input.compare_at_price) : undefined, image,
    kits: [{ key: "home", label: "Home", front: image, back: text(input.back_image_url) || undefined, color, accent }, ...extraKits],
    gallery: Array.isArray(input.gallery_images) ? input.gallery_images.map(text).filter(Boolean) : [],
    sizes: Array.isArray(sizes) && sizes.length ? ALL_SIZES.filter((size) => sizes.includes(size)) : ALL_SIZES,
    stock: typeof input.stock === "number" ? input.stock : undefined,
    badge: input.badge ? String(input.badge) : undefined, edition: input.edition === "Player Edition" ? "Player Edition" : "Fan Edition", description: String(input.description || ""),
    metaTitle: input.meta_title ? String(input.meta_title) : undefined, metaDescription: input.meta_description ? String(input.meta_description) : undefined,
    ratingValue: input.rating_value ? Number(input.rating_value) : undefined, reviewCount: input.review_count ? Number(input.review_count) : undefined,
  };
}

export async function getCatalogProducts(): Promise<Product[]> {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) return products;
  try { const response = await fetch(`${api.replace(/\/$/, "")}/products`, { next: { revalidate: 60 } }); if (!response.ok) return products; const payload = await response.json(); const rows = payload.data || payload; return Array.isArray(rows) ? rows.map(normalizeProduct) : products; }
  catch { return products; }
}

export async function getCatalogProduct(slug: string): Promise<Product | undefined> {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (api) { try { const response = await fetch(`${api.replace(/\/$/, "")}/products/${encodeURIComponent(slug)}`, { next: { revalidate: 60 } }); if (response.ok) { const payload = await response.json(); return normalizeProduct(payload.data || payload); } if (response.status === 404) return undefined; /* deleted or hidden */ } catch { /* Static catalog fallback below. */ } }
  return getProduct(slug);
}

export type HeroBanner = { title: string; subtitle?: string; desktop_image: string; mobile_image?: string; button_label?: string; button_url?: string };
export async function getHeroBanners(): Promise<HeroBanner[]> {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) return [];
  try { const response = await fetch(`${api.replace(/\/$/, "")}/banners`, { next: { revalidate: 300 } }); if (!response.ok) return []; const payload = await response.json(); const rows = payload.data || payload; return Array.isArray(rows) ? rows : []; }
  catch { return []; }
}

export type GalleryItem = { id?: number; type: "jersey" | "team" | "banner"; title: string; sport?: string | null; front_image: string; back_image?: string | null; color?: string | null; accent?: string | null };
/** The bundled list is only for when the API cannot be reached; an emptied gallery stays empty. */
export async function getGallery(): Promise<GalleryItem[]> {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) return fallbackGallery;
  try { const response = await fetch(`${api.replace(/\/$/, "")}/gallery`, { next: { revalidate: 60 } }); if (!response.ok) return fallbackGallery; const payload = await response.json(); return Array.isArray(payload.data) ? payload.data : fallbackGallery; }
  catch { return fallbackGallery; }
}

export type Category = { slug: string; name: string; description?: string | null };
/** Used only when the API cannot be reached; the admin owns the real list. */
export const fallbackCategories: Category[] = [
  { slug: "player-edition", name: "Player Edition", description: "Slim-fit performance football and cricket jerseys made for serious match-day energy." },
  { slug: "fan-edition", name: "Fan Edition", description: "Comfortable fan-fit football and cricket jerseys for the stands and everyday wear." },
  { slug: "custom-team-jerseys", name: "Custom Team Jerseys", description: "Personalized team jerseys with your colors, crest, names and numbers. Made in Bangladesh." },
  { slug: "retro-classics", name: "Retro Classics", description: "Iconic football and cricket jersey designs brought back for today's supporters." },
  { slug: "sports-gear", name: "Sports Gear", description: "Training essentials and sports gear for your next session." },
];
export async function getCategories(): Promise<Category[]> {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) return fallbackCategories;
  try { const response = await fetch(`${api.replace(/\/$/, "")}/categories`, { next: { revalidate: 60 } }); if (!response.ok) return fallbackCategories; const payload = await response.json(); return Array.isArray(payload.data) ? payload.data : fallbackCategories; }
  catch { return fallbackCategories; }
}

export type CustomerReview = { id: number; customer_name: string; district: string; review: string; photo_url?: string; rating: number; is_verified: boolean };
export async function getCustomerReviews(): Promise<CustomerReview[]> {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) return [];
  try { const response = await fetch(`${api.replace(/\/$/, "")}/reviews`, { next: { revalidate: 300 } }); if (!response.ok) return []; const payload = await response.json(); const rows = payload.data || payload; return Array.isArray(rows) ? rows : []; }
  catch { return []; }
}

export type StoreSection = { id?: number; page: string; section_key: string; title: string; subtitle?: string; body?: string; image_url?: string; mobile_image_url?: string; button_label?: string; button_url?: string; sort_order: number; is_active: boolean; settings?: Record<string, unknown> };
export async function getPageSections(page: "home" | "product"): Promise<StoreSection[]> {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) return [];
  try { const response = await fetch(`${api.replace(/\/$/, "")}/content/${page}`, { next: { revalidate: 60 } }); if (!response.ok) return []; const payload = await response.json(); return payload.data || []; }
  catch { return []; }
}

export type StorefrontSettings = { [key: string]: string | number | boolean | null | undefined };
export async function getStorefrontSettings(): Promise<StorefrontSettings> {
  const defaults: StorefrontSettings = { footer_logo_url: "/brand/tr-crest.webp", footer_tagline: "Built for the match. Made for your team.", footer_address: "Made in Bangladesh · Shipping to the USA and worldwide", footer_phone: "", footer_email: "", footer_whatsapp: "", footer_us_phone: "", footer_instagram: "https://instagram.com", footer_facebook: "https://facebook.com", product_page_badge: "Customize your match-day kit", product_page_delivery_note: "Worldwide shipping. Delivery time depends on your country.", product_page_size_note: "Measurements are garment measurements in inches." };
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) return defaults;
  try { const response = await fetch(`${api.replace(/\/$/, "")}/settings/storefront`, { next: { revalidate: 60 } }); if (!response.ok) return defaults; const payload = await response.json(); return { ...defaults, ...(payload.data || payload) }; }
  catch { return defaults; }
}
