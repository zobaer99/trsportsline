import Link from "next/link";
import { Instagram, Facebook, MessageCircle, Truck } from "lucide-react";
import { getStorefrontSettings } from "@/lib/catalog";
import { whatsappLink } from "@/lib/contact";

export default async function Footer() {
  const settings = await getStorefrontSettings();
  const whatsapp = whatsappLink(settings.footer_whatsapp);
  const usPhone = String(settings.footer_us_phone || "");
  const tagline = String(
    settings.footer_tagline || "Built for the match. Made for your team.",
  );
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img
                src={String(settings.footer_logo_url || "/brand/tr-crest.webp")}
                alt="TR Sports Line crest"
                className="h-10 w-10 rounded-full object-cover"
              />
              <span className="font-display text-[19px] font-bold uppercase leading-[.86]">
               TR Sports
                <br />
                Line
              </span>
            </Link>
            <p className="mt-5 max-w-[300px] text-xs leading-6 text-zinc-400">
              {tagline}
            </p>
            <div className="mt-5 flex gap-3">
              <a
                aria-label="Instagram"
                href={String(
                  settings.footer_instagram || "https://instagram.com",
                )}
                className="grid h-9 w-9 place-items-center border border-white/10 hover:border-lime"
              >
                <Instagram size={15} />
              </a>
              <a
                aria-label="Facebook"
                href={String(
                  settings.footer_facebook || "https://facebook.com",
                )}
                className="grid h-9 w-9 place-items-center border border-white/10 hover:border-lime"
              >
                <Facebook size={15} />
              </a>
              {whatsapp && <a
                aria-label="WhatsApp"
                href={whatsapp}
                className="grid h-9 w-9 place-items-center border border-white/10 hover:border-lime"
              >
                <MessageCircle size={15} />
              </a>}
            </div>
          </div>
          <div>
            <h3 className="footer-title">Shop</h3>
            <div className="footer-links">
              <Link href="/#shop">Football jerseys</Link>
              <Link href="/#shop">Cricket jerseys</Link>
              <Link href="/custom-jersey">Custom team kits</Link>
              <Link href="/#categories">Sports gear</Link>
            </div>
          </div>
          <div>
            <h3 className="footer-title">Help desk</h3>
            <div className="footer-links">
              <Link href="/track-order">Track your order</Link>
              <Link href="/checkout">Delivery & returns</Link>
              <Link href="/account">Customer account</Link>
              <Link href="/">Size guide</Link>
              {whatsapp && <a href={whatsapp}>Contact us</a>}
              {settings.footer_email && (
                <a href={`mailto:${settings.footer_email}`}>
                  {settings.footer_email}
                </a>
              )}
            </div>
          </div>
          <div>
            <h3 className="footer-title">Worldwide shipping</h3>
            <p className="text-xs leading-6 text-zinc-400">
              {String(
                settings.footer_address ||
                  "Made in Bangladesh · Shipping to the USA and worldwide",
              )}
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-zinc-300">
              <Truck size={15} className="text-lime" /> Tracked delivery
            </div>
            {settings.footer_phone && (
              <p className="mt-3 text-xs text-zinc-400">
                {String(settings.footer_phone)}
              </p>
            )}
            {usPhone && (
              <p className="mt-2 text-xs text-zinc-300">
                US: <a href={`tel:${usPhone.replace(/[^\d+]/g, "")}`} className="hover:text-lime">{usPhone}</a>
              </p>
            )}
            <p className="mt-3 text-xs text-zinc-500">Secure payment options</p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 TR Sports Line. All rights reserved.</span>
          <span>Made in Bangladesh · Worn worldwide</span>
        </div>
      </div>
    </footer>
  );
}
