"use client";

import Link from "next/link";
import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import type { Currency } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { QuantityInput } from "@/components/cart/quantity-input";
import { useCart } from "@/hooks/use-cart";

type AddToCartButtonProps = {
  productId: string;
  currency: Currency;
  stock: number;
};

type Feedback = { type: "success" | "error"; message: string };

export function AddToCartButton({ productId, currency, stock }: AddToCartButtonProps) {
  const { items, isReady, addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  if (stock === 0) {
    return <p className="text-sm text-muted-foreground">This product is currently out of stock.</p>;
  }

  const inCart = items.find((item) => item.productId === productId)?.quantity ?? 0;
  const maxAddable = Math.max(stock - inCart, 0);
  // The cart may change in another tab, so never go past what is still addable
  const shownQuantity = Math.min(quantity, Math.max(maxAddable, 1));

  function handleAdd() {
    const result = addItem({ productId, currency, stock }, shownQuantity);
    if (result.ok) {
      setFeedback({ type: "success", message: `Added ${shownQuantity} to your cart.` });
      setQuantity(1);
    } else {
      setFeedback({ type: "error", message: result.message });
    }
  }

  return (
    <div className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap items-center gap-3">
        <QuantityInput
          label="Quantity"
          value={shownQuantity}
          max={maxAddable}
          onChange={(value) => {
            setQuantity(value);
            setFeedback(null);
          }}
        />
        <Button onClick={handleAdd} disabled={!isReady || maxAddable === 0}>
          <ShoppingCart className="size-4" aria-hidden="true" /> Add to cart
        </Button>
      </div>

      {inCart > 0 && (
        <p className="text-sm text-muted-foreground">
          {maxAddable === 0
            ? `All ${stock} available items are in your cart.`
            : `${inCart} already in your cart.`}
        </p>
      )}

      {feedback && (
        <p
          role={feedback.type === "error" ? "alert" : "status"}
          className={feedback.type === "error" ? "text-sm text-destructive" : "text-sm text-green-600 dark:text-green-400"}
        >
          {feedback.message}{" "}
          {feedback.type === "success" && (
            <Link href="/cart" className="font-medium underline underline-offset-4">
              View cart
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
