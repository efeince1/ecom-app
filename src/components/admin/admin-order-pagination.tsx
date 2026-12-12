import Link from "next/link";
import { Button } from "@/components/ui/button";
import { adminOrdersHref, type AdminOrderFilters } from "@/lib/admin-order-queries";

type AdminOrderPaginationProps = {
  filters: AdminOrderFilters;
  pageCount: number;
};

/** Previous / Next links that keep the filter. Nothing when everything fits on one page. */
export function AdminOrderPagination({ filters, pageCount }: AdminOrderPaginationProps) {
  if (pageCount <= 1) return null;

  const { page } = filters;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
      {page > 1 ? (
        <Button asChild variant="outline" size="sm">
          <Link href={adminOrdersHref({ ...filters, page: page - 1 })}>Previous</Link>
        </Button>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Button asChild variant="outline" size="sm">
          <Link href={adminOrdersHref({ ...filters, page: page + 1 })}>Next</Link>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
