import type { Category, Currency } from "@prisma/client";

// `satisfies` makes TypeScript check these lists against the Prisma enums.
// We use type-only imports so this file is also safe in client components.
export const CATEGORIES = [
  "ELECTRONICS",
  "CLOTHING",
  "HOME",
  "SPORTS",
  "OTHER",
] as const satisfies readonly Category[];

export const CURRENCIES = ["EUR", "GBP", "TRY"] as const satisfies readonly Currency[];

export const CATEGORY_LABELS: Record<Category, string> = {
  ELECTRONICS: "Electronics",
  CLOTHING: "Clothing",
  HOME: "Home",
  SPORTS: "Sports",
  OTHER: "Other",
};

/** 1999 + "EUR" → "€19.99" */
export function formatPrice(priceCents: number, currency: Currency) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(priceCents / 100);
}

/** 1999 → "19.99" (used to fill the price input on the edit page) */
export function centsToInput(priceCents: number) {
  return (priceCents / 100).toFixed(2);
}
/** MongoDB ObjectIds are 24 hex characters. Prisma throws on anything else. */
export function isValidObjectId(id: string) {
  return /^[a-f\d]{24}$/i.test(id);
}