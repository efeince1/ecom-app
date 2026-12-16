import Form from "next/form";
import Link from "next/link";
import type { Category } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_SEARCH_LENGTH, productsHref, type ProductFilters as Filters } from "@/lib/product-queries";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/products";

const CATEGORY_FILTERS: { label: string; category: Category | null }[] = [
  { label: "All", category: null },
  ...CATEGORIES.map((category) => ({ label: CATEGORY_LABELS[category], category })),
];

/** Plain links: the filter lives in the URL, so reload, back button and sharing all work */
function CategoryLinks({ filters }: { filters: Filters }) {
  return (
    // The padding keeps the focus ring visible inside the scroll area
    <nav aria-label="Categories" className="-mx-1 overflow-x-auto p-1">
      <ul className="flex w-max gap-2">
        {CATEGORY_FILTERS.map(({ label, category }) => {
          const isActive = category === filters.category;
          return (
            <li key={label}>
              <Button asChild size="sm" variant={isActive ? "default" : "outline"} className="max-md:h-11 max-md:min-w-11">
                {/* The search stays when the category changes */}
                <Link href={productsHref({ ...filters, category })} aria-current={isActive ? "page" : undefined}>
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

/** A GET form: the search ends up in the URL, also without JavaScript */
function ProductSearch({ filters }: { filters: Filters }) {
  const { category, q } = filters;
  const isFiltered = category !== null || q !== null;

  return (
    // The key resets the input when the search changes through a link (Clear, back button)
    <Form key={`${category}:${q}`} action="/" role="search" className="flex max-w-md flex-wrap items-end gap-2">
      {/* The search stays inside the chosen category */}
      {category && <input type="hidden" name="category" value={category} />}
      <div className="min-w-0 flex-1 space-y-2">
        <Label htmlFor="product-search">Search products</Label>
        <Input id="product-search" name="q" type="search" defaultValue={q ?? ""} maxLength={MAX_SEARCH_LENGTH} />
      </div>
      <Button type="submit">Search</Button>
      {isFiltered && (
        <Button asChild variant="outline">
          <Link href="/">
            Clear<span className="sr-only"> filters</span>
          </Link>
        </Button>
      )}
    </Form>
  );
}

export function ProductFilters({ filters }: { filters: Filters }) {
  return (
    <div className="space-y-4">
      <CategoryLinks filters={filters} />
      <ProductSearch filters={filters} />
    </div>
  );
}
