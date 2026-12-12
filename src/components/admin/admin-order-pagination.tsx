import { AdminPagination } from "@/components/admin/admin-pagination";
import { adminOrdersHref, type AdminOrderFilters } from "@/lib/admin-order-queries";

type AdminOrderPaginationProps = {
  filters: AdminOrderFilters;
  pageCount: number;
};

/** Pagination of the order list that keeps the filters */
export function AdminOrderPagination({ filters, pageCount }: AdminOrderPaginationProps) {
  return (
    <AdminPagination
      page={filters.page}
      pageCount={pageCount}
      hrefForPage={(page) => adminOrdersHref({ ...filters, page })}
    />
  );
}
