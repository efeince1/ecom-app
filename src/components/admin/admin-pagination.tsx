import Link from "next/link";
import { Button } from "@/components/ui/button";

type AdminPaginationProps = {
  page: number;
  pageCount: number;
  /** The URL of another page of the same list, with its filters */
  hrefForPage: (page: number) => string;
};

/** Previous / Next links. Nothing when everything fits on one page. */
export function AdminPagination({ page, pageCount, hrefForPage }: AdminPaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
      {page > 1 ? (
        <Button asChild variant="outline" size="sm">
          <Link href={hrefForPage(page - 1)}>Previous</Link>
        </Button>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Button asChild variant="outline" size="sm">
          <Link href={hrefForPage(page + 1)}>Next</Link>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
