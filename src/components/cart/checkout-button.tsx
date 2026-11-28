"use client";

import { useState } from "react";
import { CreditCard, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CartItem } from "@/types/cart";

type CheckoutButtonProps = {
  items: CartItem[];
  disabled: boolean;
};

export function CheckoutButton({ items, disabled }: CheckoutButtonProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setIsPending(true);
    setError(null);

    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Only ids and quantities: the server looks up the prices
        body: JSON.stringify({
          items: items.map(({ productId, quantity }) => ({ productId, quantity })),
        }),
      });

      if (response.status === 401) {
        // Not logged in: log in and come back to the cart.
        // Auth0 routes need a full page load, so router.push would not work here.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/auth/login?returnTo=/cart";
        return;
      }

      const data = (await response.json()) as { url?: string; error?: string };

      if (!response.ok || !data.url) {
        setError(data.error ?? "Could not start the payment. Please try again.");
        setIsPending(false);
        return;
      }

      // Go to the Stripe-hosted payment page (keep the button disabled while leaving)
      window.location.href = data.url;
    } catch {
      setError("Network error. Please check your connection and try again.");
      setIsPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button className="w-full" size="lg" onClick={handleCheckout} disabled={disabled || isPending}>
        {isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <CreditCard className="size-4" aria-hidden="true" />
        )}
        {isPending ? "Redirecting to payment..." : "Checkout"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
