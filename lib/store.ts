"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { KitKey, Product } from "@/lib/catalog";

export type CartItem = { id: string; product: Product; kit?: KitKey; size: string; edition: string; name?: string; number?: string; patches: string[]; unitPrice: number; quantity: number };
export type Customization = { edition: string; size: string; name: string; number: string; patches: string[] };
/** Same limits the order API enforces. */
export const MAX_QUANTITY = 20;
export const MAX_LINES = 30;

type Store = {
  items: CartItem[]; customizations: Record<string, Customization>; couponCode: string; cartOpen: boolean; hydrated: boolean;
  addItem: (item: Omit<CartItem, "id">) => void; removeItem: (id: string) => void; updateQuantity: (id: string, quantity: number) => void;
  setCartOpen: (open: boolean) => void; setCustomization: (slug: string, value: Customization) => void; setCouponCode: (code: string) => void; clearCart: () => void;
};

const clamp = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, quantity));
const lineKey = (item: Omit<CartItem, "id">) => [item.product.slug, item.kit || "home", item.size, item.edition, item.name || "", item.number || "", [...item.patches].sort().join("+")].join("|");

export const useShopStore = create<Store>()(persist((set) => ({
  items: [], customizations: {}, couponCode: "", cartOpen: false, hydrated: false,
  // The same kit, size and print goes on one line instead of repeating.
  addItem: (item) => set((state) => {
    const key = lineKey(item);
    const existing = state.items.find((row) => lineKey(row) === key);
    if (existing) return { cartOpen: true, items: state.items.map((row) => row === existing ? { ...row, ...item, id: row.id, quantity: clamp(row.quantity + item.quantity) } : row) };
    if (state.items.length >= MAX_LINES) return { cartOpen: true };
    return { cartOpen: true, items: [...state.items, { ...item, id: key, quantity: clamp(item.quantity) }] };
  }),
  removeItem: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
  updateQuantity: (id, quantity) => set((state) => ({ items: state.items.map((item) => item.id === id ? { ...item, quantity: clamp(quantity) } : item) })),
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setCustomization: (slug, value) => set((state) => ({ customizations: { ...state.customizations, [slug]: value } })),
  setCouponCode: (couponCode) => set({ couponCode }),
  clearCart: () => set({ items: [], couponCode: "" }),
}), {
  name: "tr-sports-line-cart",
  skipHydration: true,
  partialize: (state) => ({ items: state.items, customizations: state.customizations, couponCode: state.couponCode }) as Store,
}));

/** Loads the saved bag after the first render, so server and browser HTML match. */
export function useLoadSavedCart() {
  useEffect(() => { void Promise.resolve(useShopStore.persist.rehydrate()).then(() => useShopStore.setState({ hydrated: true })); }, []);
}

/** Bags saved before kits existed only know the product image. */
export const cartImage = (item: CartItem) => item.product.kits?.find((kit) => kit.key === (item.kit || "home"))?.front || item.product.image;
export const cartCount = (items: CartItem[]) => items.reduce((count, item) => count + item.quantity, 0);
export const cartTotal = (items: CartItem[]) => items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
