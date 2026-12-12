"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { OrderForSession } from "@/lib/order-queries";
import { shortOrderId } from "@/lib/orders";

const POLL_INTERVAL_MS = 2000;
const MAX_TRIES = 15; // about 30 seconds

type OrderConfirmationProps = {
  stripeSessionId: string;
  /** What the server found while rendering the page: null when the webhook was not faster */
  initialOrder: OrderForSession | null;
};

/** Asks our own database, not Stripe. Throws when the answer is not a 200. */
async function fetchOrder(stripeSessionId: string): Promise<OrderForSession | null> {
  const response = await fetch(
    `/api/orders/by-session?session_id=${encodeURIComponent(stripeSessionId)}`,
    { cache: "no-store" }
  );
  if (!response.ok) throw new Error(`Looking up the order failed with status ${response.status}`);

  const data = (await response.json()) as { order: OrderForSession | null };
  return data.order;
}

/**
 * The browser comes back from Stripe at the same time as the webhook reaches our backend,
 * so the order may not exist yet. Until it does, ask again every 2 seconds, but not forever.
 */
export function OrderConfirmation({ stripeSessionId, initialOrder }: OrderConfirmationProps) {
  const [order, setOrder] = useState(initialOrder);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    if (order || gaveUp) return;

    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    let tries = 0;

    async function check() {
      tries += 1;
      let found: OrderForSession | null = null;
      try {
        found = await fetchOrder(stripeSessionId);
      } catch {
        // One failed call (e.g. a network problem) is not the end: the next try may work
      }

      if (stopped) return; // the user left while we were waiting for the answer

      if (found) {
        setOrder(found);
      } else if (tries >= MAX_TRIES) {
        setGaveUp(true);
      } else {
        timer = setTimeout(check, POLL_INTERVAL_MS);
      }
    }

    timer = setTimeout(check, POLL_INTERVAL_MS);

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [order, gaveUp, stripeSessionId]);

  return (
    // The same element stays on the page, so screen readers announce each new message
    <div aria-live="polite" className="space-y-4 rounded-lg border p-4 text-center">
      {order ? (
        <FoundOrder order={order} />
      ) : gaveUp ? (
        <>
          <p>This is taking longer than usual. Your order will appear in My orders shortly.</p>
          <MyOrdersLink />
        </>
      ) : (
        <p className="flex items-center justify-center gap-2">
          <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          We&apos;re preparing your order…
        </p>
      )}
    </div>
  );
}

function FoundOrder({ order }: { order: OrderForSession }) {
  const viewOrderLink = (
    <Button asChild>
      <Link href={`/orders/${order.id}`}>View order</Link>
    </Button>
  );

  if (order.status === "PENDING") {
    return (
      <>
        <p>Your payment is being processed. We will email you when it is confirmed.</p>
        {viewOrderLink}
      </>
    );
  }

  return (
    <>
      <p className="font-semibold">Order confirmed {shortOrderId(order.id)}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {viewOrderLink}
        <MyOrdersLink />
      </div>
    </>
  );
}

function MyOrdersLink() {
  return (
    <Button asChild variant="outline">
      <Link href="/orders">My orders</Link>
    </Button>
  );
}
