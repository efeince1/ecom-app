import "server-only";
import { cache } from "react";
import type { Category, Prisma } from "@prisma/client";
import type { SearchParams } from "@/lib/admin-order-queries";
import { escapeRegex } from "@/lib/escape-regex";
import { prisma } from "@/lib/prisma";
import { CATEGORIES, isValidObjectId } from "@/lib/products";

export const MAX_SEARCH_LENGTH = 60;

export type ProductFilters = {
  category: Category | null;
  /** Part of a product name */
  q: string | null;
};

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

/**
 * Reads the filters of the home page from the URL, where anyone can type anything.
 * An unknown category is ignored: Prisma throws on a value that is not in the enum.
 */
export function parseProductFilters({ category, q }: SearchParams): ProductFilters {
  return {
    category: typeof category === "string" && isCategory(category) ? category : null,
    q: (typeof q === "string" && q.trim().slice(0, MAX_SEARCH_LENGTH).trim()) || null,
  };
}

/** The URL of the home page with these filters (the opposite of parseProductFilters) */
export function productsHref({ category, q }: ProductFilters) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (q) params.set("q", q);

  const query = params.toString();
  return query ? `/?${query}` : "/";
}

/** Customers only ever see active products: drafts are never part of the result */
export function storeProductWhere({ category, q }: ProductFilters): Prisma.ProductWhereInput {
  return {
    isActive: true,
    ...(category && { category }),
    ...(q && { name: { contains: escapeRegex(q), mode: "insensitive" } }),
  };
}

/**
 * One active product, or null (also for drafts and malformed ids, where Prisma would throw).
 * cache(): the page and its generateMetadata share one database query per request.
 */
export const getStoreProduct = cache(async (id: string) => {
  if (!isValidObjectId(id)) return null;

  return prisma.product.findFirst({ where: { id, isActive: true } });
});

/** The products of the home page, newest first */
export async function getStoreProducts(filters: ProductFilters) {
  return prisma.product.findMany({
    where: storeProductWhere(filters),
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      priceCents: true,
      currency: true,
      category: true,
      stock: true,
      imageUrls: true,
    },
  });
}
