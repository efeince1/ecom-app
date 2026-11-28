import Image from "next/image";
import Link from "next/link";
import { ImageOff, Pencil, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { prisma } from "@/lib/prisma";
import { CATEGORY_LABELS, formatPrice } from "@/lib/products";

export default async function AdminProductsPage() {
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
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Products</h1>
          <p className="text-muted-foreground">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/products/new">
            <Plus className="size-4" aria-hidden="true" /> Add product
          </Link>
        </Button>
      </div>

      {products.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="text-muted-foreground">No products yet.</p>
          <Button asChild variant="link">
            <Link href="/admin/products/new">Add your first product</Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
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
                    {product.imageUrls[0] ? (
                      <Image
                        src={product.imageUrls[0]}
                        alt=""
                        width={48}
                        height={48}
                        className="size-12 rounded-md border object-cover"
                      />
                    ) : (
                      <div className="flex size-12 items-center justify-center rounded-md border bg-muted">
                        <ImageOff className="size-5 text-muted-foreground" aria-label="No image" />
                      </div>
                    )}
                  </td>
                  <td className="p-3 font-medium">{product.name}</td>
                  <td className="p-3">{CATEGORY_LABELS[product.category]}</td>
                  <td className="p-3 whitespace-nowrap">
                    {formatPrice(product.priceCents, product.currency)}
                  </td>
                  <td className="p-3">{product.stock}</td>
                  <td className="p-3">
                    <Badge variant={product.isActive ? "default" : "secondary"}>
                      {product.isActive ? "Active" : "Draft"}
                    </Badge>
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
      )}
    </section>
  );
}