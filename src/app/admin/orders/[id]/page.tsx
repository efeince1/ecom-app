import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminOrderDetail } from "@/components/admin/admin-order-detail";
import { getAdminOrder } from "@/lib/admin-order-queries";

// Protected by proxy.ts and the admin layout, like every page in this folder
export const metadata: Metadata = {
  title: "Order details",
};

type AdminOrderPageProps = {
  params: Promise<{ id: string }>;
};

async function Order({ params }: AdminOrderPageProps) {
  const { id } = await params;
  const order = await getAdminOrder(id);

  if (!order) {
    notFound();
  }

  return <AdminOrderDetail order={order} />;
}

function OrderSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-8" role="status">
      <span className="sr-only">Loading order...</span>
      <div className="h-5 w-32 animate-pulse rounded bg-muted" />
      <div className="space-y-2">
        <div className="h-9 w-64 max-w-full animate-pulse rounded-md bg-muted" />
        <div className="h-5 w-48 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="h-8 w-40 animate-pulse rounded-md bg-muted" />
      <div className="h-48 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

export default function AdminOrderPage({ params }: AdminOrderPageProps) {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <Order params={params} />
    </Suspense>
  );
}
