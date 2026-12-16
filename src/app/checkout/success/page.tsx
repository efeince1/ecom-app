import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import type Stripe from "stripe";
import type { Currency } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { ClearCart } from "@/components/cart/clear-cart";
import { OrderConfirmation } from "@/components/orders/order-confirmation";
import { auth0 } from "@/lib/auth0";
import { getCustomerOrderBySession } from "@/lib/order-queries";
import { formatPrice } from "@/lib/products";
import { getStripe } from "@/lib/stripe";

export const metadata: Metadata = {
  title: "Order confirmation",
};

type SuccessPageProps = {
  searchParams: Promise<{ session_id?: string }>;
};

function InfoMessage({ title, text }: { title: string; text: string }) {
  return (
    <section className="mx-auto max-w-xl space-y-4 text-center">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{text}</p>
      <Button asChild>
        <Link href="/cart">Back to cart</Link>
      </Button>
    </section>
  );
}

export default async function CheckoutSuccessPage({ searchParams }: SuccessPageProps) {
  const { session_id: sessionId } = await searchParams;

  const session = await auth0.getSession();
  if (!session) {
    // Come back to this same order after logging in
    const returnTo = sessionId ? `/checkout/success?session_id=${sessionId}` : "/cart";
    redirect(`/auth/login?returnTo=${encodeURIComponent(returnTo)}`);
  }

  if (!sessionId?.startsWith("cs_")) {
    notFound();
  }

  // Never trust the URL alone: ask Stripe what really happened
  let checkout: Stripe.Checkout.Session;
  try {
    checkout = await getStripe().checkout.sessions.retrieve(sessionId, { expand: ["line_items"] });
  } catch {
    notFound();
  }

  // Only the person who paid may see this order. Same answer as for an unknown session id above.
  if (checkout.metadata?.auth0UserId !== session.user.sub) {
    notFound();
  }

  if (checkout.status === "open") {
    redirect("/cart"); // payment was not finished
  }

  if (checkout.status !== "complete") {
    return (
      <InfoMessage
        title="Payment not completed"
        text="This checkout has expired. Your cart is still saved, so you can try again."
      />
    );
  }

  // null when the browser was faster than the webhook: OrderConfirmation keeps asking
  const order = await getCustomerOrderBySession(session.user.sub, sessionId);

  const currency = (checkout.currency ?? "eur").toUpperCase() as Currency;
  const lineItems = checkout.line_items?.data ?? [];
  const email = checkout.customer_details?.email ?? session.user.email;

  return (
    <section className="mx-auto max-w-xl space-y-6">
      <ClearCart />

      <div className="space-y-2 text-center">
        <CheckCircle2 className="mx-auto size-12 text-green-600 dark:text-green-400" aria-hidden="true" />
        <h1 className="text-3xl font-bold tracking-tight">Thank you for your order!</h1>
        {email && <p className="text-muted-foreground">A receipt will be sent to {email}.</p>}
      </div>

      <OrderConfirmation stripeSessionId={sessionId} initialOrder={order} />

      <div className="rounded-lg border">
        <h2 className="border-b p-4 font-semibold">Order summary</h2>
        <ul className="divide-y">
          {lineItems.map((lineItem) => (
            <li key={lineItem.id} className="flex justify-between gap-4 p-4 text-sm">
              <span>
                {lineItem.description} × {lineItem.quantity}
              </span>
              <span className="tabular-nums">{formatPrice(lineItem.amount_total, currency)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t p-4 font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{formatPrice(checkout.amount_total ?? 0, currency)}</span>
        </div>
      </div>

      <div className="text-center">
        <Button asChild>
          <Link href="/">Continue shopping</Link>
        </Button>
      </div>
    </section>
  );
}
