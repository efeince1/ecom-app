import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { OrderDetail } from "@/components/orders/order-detail";
import { auth0 } from "@/lib/auth0";
import { getCustomerOrder } from "@/lib/order-queries";

// Static on purpose: the title says nothing about whether the order exists
export const metadata: Metadata = {
  title: "Order details",
};

type OrderPageProps = {
  params: Promise<{ id: string }>;
};

async function CustomerOrder({ params }: OrderPageProps) {
  const { id } = await params;
  const session = await auth0.getSession();

  // The proxy already redirects logged-out visitors; the page checks again before reading data
  if (!session) {
    redirect(`/auth/login?returnTo=${encodeURIComponent(`/orders/${id}`)}`);
  }

  const order = await getCustomerOrder(session.user.sub, id);

  // Same answer for "does not exist", "belongs to someone else" and "malformed id"
  if (!order) {
    notFound();
  }

  return <OrderDetail order={order} />;
}

function OrderDetailSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-8" role="status">
      <span className="sr-only">Loading order...</span>
      <div className="h-5 w-36 animate-pulse rounded bg-muted" />
      <div className="space-y-2">
        <div className="h-9 w-64 max-w-full animate-pulse rounded-md bg-muted" />
        <div className="h-5 w-48 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="h-48 animate-pulse rounded-lg bg-muted" />
      <div className="h-36 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

export default function OrderPage({ params }: OrderPageProps) {
  return (
    // Reading params and the session is dynamic: cacheComponents needs a Suspense boundary
    <Suspense fallback={<OrderDetailSkeleton />}>
      <CustomerOrder params={params} />
    </Suspense>
  );
}
