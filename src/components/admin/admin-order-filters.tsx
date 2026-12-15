import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { adminOrdersHref, type AdminOrderFilters as Filters } from "@/lib/admin-order-queries";
import { ORDER_STATUS_LABELS } from "@/lib/orders";

// In the order an admin needs them: PAID orders are waiting to be shipped
const STATUS_FILTERS: OrderStatus[] = ["PAID", "SHIPPED", "DELIVERED", "PENDING", "CANCELLED", "REFUNDED"];

const FILTERS: { label: string; status: OrderStatus | null; needsReview: boolean }[] = [
  { label: "All", status: null, needsReview: false },
  ...STATUS_FILTERS.map((status) => ({
    label: status === "PENDING" ? "Pending" : ORDER_STATUS_LABELS[status],
    status,
    needsReview: false,
  })),
  { label: "Needs review", status: null, needsReview: true },
];

/** Plain links: the filter lives in the URL, so reload, back button and sharing all work */
export function AdminOrderFilters({ filters }: { filters: Filters }) {
  return (
    // The padding keeps the focus ring visible inside the scroll area
    <nav aria-label="Filter orders" className="-mx-1 overflow-x-auto p-1">
      <ul className="flex w-max gap-2">
        {FILTERS.map(({ label, status, needsReview }) => {
          const isActive = status === filters.status && needsReview === filters.needsReview;
          return (
            <li key={label}>
              <Button asChild size="sm" variant={isActive ? "default" : "outline"} className="max-md:h-11 max-md:min-w-11">
                <Link
                  href={adminOrdersHref({ ...filters, status, needsReview, page: 1 })}
                  aria-current={isActive ? "page" : undefined}
                >
                  {label}
                </Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
