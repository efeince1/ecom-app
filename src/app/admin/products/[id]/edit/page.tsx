import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { prisma } from "@/lib/prisma";
import { centsToInput, isValidObjectId } from "@/lib/products";
import { updateProduct } from "../../actions";

type EditProductPageProps = {
  params: Promise<{ id: string }>;
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
});

export default async function EditProductPage({ params }: EditProductPageProps) {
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
