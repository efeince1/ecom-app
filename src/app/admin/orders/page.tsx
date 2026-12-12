import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminOrderFilters } from "@/components/admin/admin-order-filters";
import { AdminOrderPagination } from "@/components/admin/admin-order-pagination";
import { AdminOrderTable } from "@/components/admin/admin-order-table";
import { adminOrdersHref, getAdminOrders, parseAdminOrderFilters } from "@/lib/admin-order-queries";
import { getCustomerEmail } from "@/lib/admin-user-queries";

// Protected by proxy.ts and the admin layout, like every page in this folder
export const metadata: Metadata = {
  title: "Orders",
};

type AdminOrdersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function Orders({ searchParams }: AdminOrdersPageProps) {
  const filters = parseAdminOrderFilters(await searchParams);
  const [{ orders, total, pageCount }, customerEmail] = await Promise.all([
    getAdminOrders(filters),
    filters.customer ? getCustomerEmail(filters.customer) : null,
  ]);

  // e.g. an old link to page 3 when there are only 2 pages left
  if (filters.page > pageCount) {
    redirect(adminOrdersHref({ ...filters, page: pageCount }));
  }

  return (
    <>
      {filters.customer && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="break-all">Orders of {customerEmail || "an unknown customer"}</span>
          <Link
            href={adminOrdersHref({ ...filters, customer: null, page: 1 })}
            className="rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Clear<span className="sr-only"> customer filter</span>
          </Link>
        </p>
      )}
      <AdminOrderFilters filters={filters} />
      <p className="text-sm text-muted-foreground">
        {total} {total === 1 ? "order" : "orders"}
      </p>
      <AdminOrderTable orders={orders} />
      <AdminOrderPagination filters={filters} pageCount={pageCount} />
    </>
  );
}

function OrdersSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading orders...</span>
      <div className="h-8 w-full max-w-2xl animate-pulse rounded-md bg-muted" />
      <div className="h-5 w-20 animate-pulse rounded-md bg-muted" />
      <div className="h-64 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

export default function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Orders</h1>

      {/* Reading searchParams is dynamic: cacheComponents needs a Suspense boundary */}
      <Suspense fallback={<OrdersSkeleton />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
