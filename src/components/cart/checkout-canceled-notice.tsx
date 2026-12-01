"use client";

import { useSearchParams } from "next/navigation";

/** Shown when Stripe sends the user back with ?checkout=canceled */
export function CheckoutCanceledNotice() {
  const searchParams = useSearchParams();

  if (searchParams.get("checkout") !== "canceled") {
    return null;
  }

  return (
    <p role="status" className="rounded-lg border p-4 text-sm">
      Payment was canceled. Your cart is still here, so you can check out whenever you&apos;re ready.
    </p>
  );
}
