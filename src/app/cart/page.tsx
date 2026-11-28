import { CartView } from "@/components/cart/cart-view";

export default function CartPage() {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Your cart</h1>
      <CartView />
    </section>
  );
}
