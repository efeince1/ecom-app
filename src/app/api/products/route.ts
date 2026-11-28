import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { isValidObjectId } from "@/lib/products";
import type { CartProduct } from "@/types/cart";

const MAX_IDS = 50;

/**
 * GET /api/products?ids=id1,id2
 * Public product info for the cart page. Only active products are returned,
 * so the cart can show which items are no longer available.
 */
export async function GET(request: NextRequest) {
  const ids = (request.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(isValidObjectId)
    .slice(0, MAX_IDS);

  if (ids.length === 0) {
    return Response.json({ products: [] });
  }

  const products = await prisma.product.findMany({
    where: { id: { in: ids }, isActive: true },
    select: { id: true, name: true, priceCents: true, currency: true, stock: true, imageUrls: true },
  });

  const result: CartProduct[] = products.map(({ imageUrls, ...product }) => ({
    ...product,
    imageUrl: imageUrls[0] ?? null,
  }));

  return Response.json({ products: result });
}
