import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/product-card";
import { ProductFilters } from "@/components/product-filters";
import { Button } from "@/components/ui/button";
import type { SearchParams } from "@/lib/admin-order-queries";
import { getStoreProducts, parseProductFilters } from "@/lib/product-queries";

/** Cards in the first row on desktop (lg:grid-cols-4); on phones these are the first two rows */
const FIRST_ROW = 4;

type HomePageProps = {
  searchParams: Promise<SearchParams>;
};

async function Products({ searchParams }: HomePageProps) {
  const filters = parseProductFilters(await searchParams);
  const products = await getStoreProducts(filters);
  const isFiltered = filters.category !== null || filters.q !== null;

  return (
    <>
      <ProductFilters filters={filters} />

      {products.length === 0 ? (
        isFiltered ? (
          <div className="rounded-lg border border-dashed p-10 text-center">
            <p className="text-muted-foreground">No products match your search.</p>
            <Button asChild variant="link">
              <Link href="/">Show all products</Link>
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground">No products yet. Check back soon!</p>
        )
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product, index) => (
              <li key={product.id}>
                <ProductCard product={product} isAboveTheFold={index < FIRST_ROW} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function ProductsSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading products...</span>
      <div className="h-8 w-full max-w-xl animate-pulse rounded-md bg-muted max-md:h-11" />
      <div className="h-14 w-full max-w-md animate-pulse rounded-md bg-muted" />
      <div className="h-5 w-24 animate-pulse rounded bg-muted" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="space-y-2">
            <div className="aspect-square animate-pulse rounded-lg bg-muted" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <section id="products" className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Welcome to MiniCommerce</h1>
        <p className="text-muted-foreground">Browse our latest products.</p>
      </div>

      {/* Reading searchParams is dynamic: cacheComponents needs a Suspense boundary */}
      <Suspense fallback={<ProductsSkeleton />}>
        <Products searchParams={searchParams} />
      </Suspense>
    </section>
  );
}