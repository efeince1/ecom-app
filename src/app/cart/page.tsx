import type { Metadata } from "next";
import { Suspense } from "react";
import { CartView } from "@/components/cart/cart-view";
import { CheckoutCanceledNotice } from "@/components/cart/checkout-canceled-notice";

export const metadata: Metadata = {
  title: "Your cart",
};

export default function CartPage() {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Your cart</h1>
      {/* useSearchParams needs a Suspense boundary */}
      <Suspense fallback={null}>
        <CheckoutCanceledNotice />
      </Suspense>
      <CartView />
    </section>
  );
}
