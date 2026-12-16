import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ImageOff } from "lucide-react";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { Badge } from "@/components/ui/badge";
import { getStoreProduct } from "@/lib/product-queries";
import { CATEGORY_LABELS, formatPrice } from "@/lib/products";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await getStoreProduct((await params).id);

  // The not-found page's own title only applies to unknown URLs, not to notFound() in a page
  return product
    ? { title: product.name, description: product.description.slice(0, 160) }
    : { title: "Page not found" };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;

  // Customers only see active products
  const product = await getStoreProduct(id);

  if (!product) {
    notFound();
  }

  const [mainImage, ...otherImages] = product.imageUrls;
  const inStock = product.stock > 0;

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground max-md:min-h-11">
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to products
      </Link>

      <article className="grid gap-8 md:grid-cols-2">
        {/* Images */}
        <div className="space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-lg border bg-muted">
            {mainImage ? (
              <Image
                src={mainImage}
                alt={product.name}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                // The main image is the LCP of this page
                loading="eager"
                fetchPriority="high"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <ImageOff className="size-10 text-muted-foreground" aria-label="No image" />
              </div>
            )}
          </div>

          {otherImages.length > 0 && (
            <ul className="grid grid-cols-4 gap-2">
              {otherImages.map((url, index) => (
                <li key={url} className="relative aspect-square overflow-hidden rounded-md border">
                  <Image
                    src={url}
                    alt={`${product.name}, image ${index + 2}`}
                    fill
                    sizes="(min-width: 768px) 12vw, 25vw"
                    className="object-cover"
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Details */}
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{CATEGORY_LABELS[product.category]}</p>
          <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
          <p className="text-2xl font-semibold">{formatPrice(product.priceCents, product.currency)}</p>

          <Badge variant={inStock ? "outline" : "secondary"}>
            {inStock ? `${product.stock} in stock` : "Out of stock"}
          </Badge>

          <p className="whitespace-pre-line text-muted-foreground">{product.description}</p>

          <AddToCartButton productId={product.id} currency={product.currency} stock={product.stock} />
        </div>
      </article>
    </div>
  );
}
