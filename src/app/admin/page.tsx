import Link from "next/link";
import { Package, ShoppingBag } from "lucide-react";
import { auth0 } from "@/lib/auth0";
import { prisma } from "@/lib/prisma";

export default async function AdminPage() {
  const [session, productCount] = await Promise.all([
    auth0.getSession(),
    prisma.product.count(),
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

        {/* Not a link yet. No opacity here: it makes the gray text too light to read (WCAG contrast) */}
        <div className="rounded-lg border border-dashed p-6 text-muted-foreground">
          <ShoppingBag className="mb-3 size-6" aria-hidden="true" />
          <h2 className="font-semibold">Orders</h2>
          <p className="text-sm text-muted-foreground">View customer orders.</p>
          <p className="mt-2 text-xs text-muted-foreground">Coming soon</p>
        </div>
      </div>
    </section>
  );
}