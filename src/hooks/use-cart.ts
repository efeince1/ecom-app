"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Currency } from "@prisma/client";
import { CURRENCIES } from "@/lib/products";
import type { CartItem } from "@/types/cart";

export const STORAGE_KEY = "minicommerce-cart";
const EMPTY_CART: CartItem[] = [];
const listeners = new Set<() => void>();

// ─── A tiny store around localStorage ────────────────────────────────────────

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.productId === "string" &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    CURRENCIES.includes(item.currency as Currency)
  );
}

function parseCart(raw: string | null): CartItem[] {
  if (!raw) return EMPTY_CART;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCartItem) : EMPTY_CART;
  } catch {
    return EMPTY_CART; // broken data in storage → start with an empty cart
  }
}

// useSyncExternalStore needs the same array back while nothing changed
let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_CART;

function getSnapshot(): CartItem[] {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return cachedItems; // storage blocked (e.g. some private modes)
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = parseCart(raw);
  }
  return cachedItems;
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART; // the server has no localStorage
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Fired when the cart changes in another tab
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function writeCart(items: CartItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // storage full or blocked: nothing we can do here
  }
  listeners.forEach((listener) => listener());
}

const subscribeToNothing = () => () => {};

// ─── The hook ────────────────────────────────────────────────────────────────

export type AddToCartResult = { ok: true } | { ok: false; message: string };

type AddToCartProduct = {
  productId: string;
  currency: Currency;
  stock: number;
};

export function useCart() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // false on the server and during hydration, true once the cart is read
  const isReady = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  const addItem = useCallback((product: AddToCartProduct, quantity: number): AddToCartResult => {
    const current = getSnapshot();

    const otherCurrency = current.find((item) => item.currency !== product.currency);
    if (otherCurrency) {
      return {
        ok: false,
        message: `Your cart has products in ${otherCurrency.currency}. Products in different currencies can't be paid together.`,
      };
    }

    const existing = current.find((item) => item.productId === product.productId);
    const newQuantity = (existing?.quantity ?? 0) + quantity;
    if (newQuantity > product.stock) {
      return {
        ok: false,
        message: existing
          ? `You already have ${existing.quantity} in your cart. Only ${product.stock} in stock.`
          : `Only ${product.stock} in stock.`,
      };
    }

    writeCart(
      existing
        ? current.map((item) =>
            item.productId === product.productId ? { ...item, quantity: newQuantity } : item
          )
        : [...current, { productId: product.productId, quantity, currency: product.currency }]
    );
    return { ok: true };
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    const current = getSnapshot();
    writeCart(
      quantity <= 0
        ? current.filter((item) => item.productId !== productId)
        : current.map((item) => (item.productId === productId ? { ...item, quantity } : item))
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    writeCart(getSnapshot().filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => writeCart([]), []);

  return { items, totalQuantity, isReady, addItem, updateQuantity, removeItem, clearCart };
}
