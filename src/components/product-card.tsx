import Image from "next/image";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import type { Category, Currency } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS, formatPrice } from "@/lib/products";

type ProductCardProps = {
  product: {
    id: string;
    name: string;
    priceCents: number;
    currency: Currency;
    category: Category;
    stock: number;
    imageUrls: string[];
  };
  /** Cards in the first row: the image loads at once with high priority (it is the LCP) */
  isAboveTheFold?: boolean;
};

export function ProductCard({ product, isAboveTheFold = false }: ProductCardProps) {
  const image = product.imageUrls[0];
  const isSoldOut = product.stock === 0;

  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <div className="relative aspect-square bg-muted">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            // Next.js 16: loading + fetchPriority instead of the deprecated `priority`. The other cards stay lazy.
            loading={isAboveTheFold ? "eager" : "lazy"}
            fetchPriority={isAboveTheFold ? "high" : undefined}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <ImageOff className="size-8 text-muted-foreground" aria-hidden="true" />
          </div>
        )}
        {isSoldOut && (
          <Badge variant="secondary" className="absolute top-2 left-2">
            Out of stock
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-xs text-muted-foreground">{CATEGORY_LABELS[product.category]}</p>
        {/* Always two lines high, so prices line up across a row even when only some names wrap */}
        <h2 className="line-clamp-2 min-h-12 leading-6 font-medium">{product.name}</h2>
        <p className="mt-auto pt-2 font-semibold">{formatPrice(product.priceCents, product.currency)}</p>
      </div>
    </Link>
  );
}