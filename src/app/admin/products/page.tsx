import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { AdminProductTable } from "@/components/admin/admin-product-table";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";

// Protected by proxy.ts and the admin layout, like every page in this folder
export const metadata: Metadata = {
  title: "Products",
};

async function Products() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      category: true,
      priceCents: true,
      currency: true,
      stock: true,
      isActive: true,
      imageUrls: true,
    },
  });

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {products.length} {products.length === 1 ? "product" : "products"}
      </p>
      <AdminProductTable products={products} />
    </>
  );
}

function ProductsSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading products...</span>
      <div className="h-5 w-24 animate-pulse rounded-md bg-muted" />
      <div className="h-64 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Products</h1>
        <Button asChild>
          <Link href="/admin/products/new">
            <Plus className="size-4" aria-hidden="true" /> Add product
          </Link>
        </Button>
      </div>

      {/* Reading the database is dynamic: cacheComponents needs a Suspense boundary */}
      <Suspense fallback={<ProductsSkeleton />}>
        <Products />
      </Suspense>
    </section>
  );
}