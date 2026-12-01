"use client";

import { useEffect } from "react";
import { useCart } from "@/hooks/use-cart";

/** Empties the cart once the success page is shown. Renders nothing. */
export function ClearCart() {
  const { clearCart } = useCart();

  useEffect(() => {
    clearCart();
  }, [clearCart]);

  return null;
}
