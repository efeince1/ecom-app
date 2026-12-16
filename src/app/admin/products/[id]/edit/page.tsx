import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { prisma } from "@/lib/prisma";
import { centsToInput, isValidObjectId } from "@/lib/products";
import { updateProduct } from "../../actions";

// Protected by proxy.ts and the admin layout, like every page in this folder
export const metadata: Metadata = {
  title: "Edit product",
};

type EditProductPageProps = {
  params: Promise<{ id: string }>;
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
});

async function EditProduct({ params }: EditProductPageProps) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    notFound();
  }

  const product = await prisma.product.findUnique({ where: { id } });

  if (!product) {
    notFound();
  }

  // The product id is fixed on the server; the form only sends the editable fields
  const updateProductWithId = updateProduct.bind(null, product.id);

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground max-md:min-h-11"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to products
      </Link>

      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Edit product</h1>
        <p className="text-muted-foreground">{product.name}</p>
      </div>

      {/* Read-only system fields */}
      <div className="space-y-2">
        <dl className="grid gap-4 rounded-lg border bg-muted/40 p-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Product ID</dt>
            <dd className="font-mono break-all">{product.id}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Created</dt>
            <dd>{dateFormat.format(product.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Last updated</dt>
            <dd>{dateFormat.format(product.updatedAt)}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          These fields are managed by the system and can&apos;t be edited.
        </p>
      </div>

      <ProductForm
        action={updateProductWithId}
        submitLabel="Save changes"
        existingImages={product.imageUrls}
        initialValues={{
          name: product.name,
          description: product.description,
          price: centsToInput(product.priceCents),
          currency: product.currency,
          category: product.category,
          stock: String(product.stock),
          isActive: product.isActive,
        }}
      />
    </section>
  );
}

function EditProductSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6" role="status">
      <span className="sr-only">Loading product...</span>
      <div className="h-5 w-36 animate-pulse rounded bg-muted" />
      <div className="space-y-2">
        <div className="h-9 w-48 animate-pulse rounded-md bg-muted" />
        <div className="h-5 w-64 max-w-full animate-pulse rounded-md bg-muted" />
      </div>
      <div className="h-20 animate-pulse rounded-lg bg-muted" />
      <div className="h-96 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

export default function EditProductPage({ params }: EditProductPageProps) {
  return (
    // Reading params and the database is dynamic: cacheComponents needs a Suspense boundary
    <Suspense fallback={<EditProductSkeleton />}>
      <EditProduct params={params} />
    </Suspense>
  );
}
