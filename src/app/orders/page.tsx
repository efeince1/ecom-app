import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OrderList } from "@/components/orders/order-list";
import { auth0 } from "@/lib/auth0";
import { getCustomerOrders } from "@/lib/order-queries";

export const metadata: Metadata = {
  title: "My orders",
};

async function CustomerOrders() {
  const session = await auth0.getSession();

  // The proxy already redirects logged-out visitors; the page checks again before reading data
  if (!session) {
    redirect("/auth/login?returnTo=/orders");
  }

  const orders = await getCustomerOrders(session.user.sub);

  return <OrderList orders={orders} />;
}

function OrderListSkeleton() {
  return (
    <div className="space-y-3" role="status">
      <span className="sr-only">Loading orders...</span>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-lg bg-muted md:h-14" />
      ))}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <section className="space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">My orders</h1>

      {/* Reading the session is dynamic: cacheComponents needs a Suspense boundary */}
      <Suspense fallback={<OrderListSkeleton />}>
        <CustomerOrders />
      </Suspense>
    </section>
  );
}
