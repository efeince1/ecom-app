import Link from "next/link";
import { Package, ShoppingBag } from "lucide-react";
import { auth0 } from "@/lib/auth0";
import { prisma } from "@/lib/prisma";

export default async function AdminPage() {
  const [session, productCount, orderCount] = await Promise.all([
    auth0.getSession(),
    prisma.product.count(),
    prisma.order.count(),
  ]);

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">Signed in as {session?.user.email}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/products"
          className="rounded-lg border p-6 transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Package className="mb-3 size-6" aria-hidden="true" />
          <h2 className="font-semibold">Products</h2>
          <p className="text-sm text-muted-foreground">Add, edit and delete products.</p>
          <p className="mt-2 text-sm font-medium">
            {productCount} {productCount === 1 ? "product" : "products"}
          </p>
        </Link>

        <Link
          href="/admin/orders"
          className="rounded-lg border p-6 transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ShoppingBag className="mb-3 size-6" aria-hidden="true" />
          <h2 className="font-semibold">Orders</h2>
          <p className="text-sm text-muted-foreground">View customer orders.</p>
          <p className="mt-2 text-sm font-medium">
            {orderCount} {orderCount === 1 ? "order" : "orders"}
          </p>
        </Link>
      </div>
    </section>
  );
}