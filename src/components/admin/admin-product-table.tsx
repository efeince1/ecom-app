import Image from "next/image";
import Link from "next/link";
import { ImageOff, Pencil } from "lucide-react";
import type { Category, Currency } from "@prisma/client";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS, formatPrice } from "@/lib/products";

export type AdminProduct = {
  id: string;
  name: string;
  category: Category;
  priceCents: number;
  currency: Currency;
  stock: number;
  isActive: boolean;
  imageUrls: string[];
};

function ProductImage({ product }: { product: AdminProduct }) {
  return product.imageUrls[0] ? (
    <Image
      src={product.imageUrls[0]}
      alt=""
      width={48}
      height={48}
      className="size-12 shrink-0 rounded-md border object-cover"
    />
  ) : (
    <div className="flex size-12 shrink-0 items-center justify-center rounded-md border bg-muted">
      <ImageOff className="size-5 text-muted-foreground" aria-label="No image" />
    </div>
  );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return <Badge variant={isActive ? "default" : "secondary"}>{isActive ? "Active" : "Draft"}</Badge>;
}

/** A table from md up, one card per product on small screens (CSS shows only one of them) */
export function AdminProductTable({ products }: { products: AdminProduct[] }) {
  if (products.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="text-muted-foreground">No products yet.</p>
        <Button asChild variant="link">
          <Link href="/admin/products/new">Add your first product</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <ul aria-label="All products" className="space-y-3 md:hidden">
        {products.map((product) => (
          <li key={product.id} className="space-y-3 rounded-lg border p-4">
            <div className="flex gap-3">
              <ProductImage product={product} />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-medium wrap-anywhere">{product.name}</p>
                <p className="text-sm text-muted-foreground">{CATEGORY_LABELS[product.category]}</p>
              </div>
              <div>
                <StatusBadge isActive={product.isActive} />
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 text-sm">
              <p className="font-semibold tabular-nums">{formatPrice(product.priceCents, product.currency)}</p>
              <p className="text-muted-foreground">{product.stock} in stock</p>
            </div>
            <div className="flex items-start gap-2">
              <Button asChild variant="outline" className="flex-1">
                <Link href={`/admin/products/${product.id}/edit`}>
                  <Pencil className="size-4" aria-hidden="true" /> Edit<span className="sr-only"> {product.name}</span>
                </Link>
              </Button>
              <div className="flex-1 [&>div]:items-stretch">
                <DeleteProductButton productId={product.id} productName={product.name} className="h-11 w-full" />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">All products</caption>
          <thead className="border-b bg-muted/50 text-left">
            <tr>
              <th scope="col" className="p-3 font-medium">Image</th>
              <th scope="col" className="p-3 font-medium">Name</th>
              <th scope="col" className="p-3 font-medium">Category</th>
              <th scope="col" className="p-3 font-medium">Price</th>
              <th scope="col" className="p-3 font-medium">Stock</th>
              <th scope="col" className="p-3 font-medium">Status</th>
              <th scope="col" className="p-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b last:border-0">
                <td className="p-3">
                  <ProductImage product={product} />
                </td>
                <td className="p-3 font-medium">{product.name}</td>
                <td className="p-3">{CATEGORY_LABELS[product.category]}</td>
                <td className="p-3 whitespace-nowrap">{formatPrice(product.priceCents, product.currency)}</td>
                <td className="p-3">{product.stock}</td>
                <td className="p-3">
                  <StatusBadge isActive={product.isActive} />
                </td>
                <td className="p-3">
                  <div className="flex items-start justify-end gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/products/${product.id}/edit`}>
                        <Pencil className="size-4" aria-hidden="true" /> Edit
                      </Link>
                    </Button>
                    <DeleteProductButton productId={product.id} productName={product.name} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
