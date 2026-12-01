import type { Currency } from "@prisma/client";

/** What we keep in localStorage: no prices, those always come from the server. */
export type CartItem = {
  productId: string;
  quantity: number;
  currency: Currency;
};

/** Fresh product info for the cart page, from /api/products. */
export type CartProduct = {
  id: string;
  name: string;
  priceCents: number;
  currency: Currency;
  stock: number;
  imageUrl: string | null;
};
