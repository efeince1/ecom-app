import type { Metadata } from "next";
import Link from "next/link";
import { Package, ShoppingBag, TriangleAlert, Truck, Users, type LucideIcon } from "lucide-react";
import { auth0 } from "@/lib/auth0";
import { prisma } from "@/lib/prisma";

// Protected by proxy.ts and the admin layout, like every page in this folder
export const metadata: Metadata = {
  title: "Admin dashboard",
};

type DashboardCardProps = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  count: number;
  /** Singular; the plural adds an "s" */
  unit: string;
};

function DashboardCard({ href, icon: Icon, title, description, count, unit }: DashboardCardProps) {
  return (
    <Link
      href={href}
      className="rounded-lg border p-6 transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Icon className="mb-3 size-6" aria-hidden="true" />
      <h2 className="font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
      <p className="mt-2 text-sm font-medium">
        {count} {count === 1 ? unit : `${unit}s`}
      </p>
    </Link>
  );
}

export default async function AdminPage() {
  const [session, [toShipCount, reviewCount, orderCount, userCount, productCount]] = await Promise.all([
    auth0.getSession(),
    prisma.$transaction([
      prisma.order.count({ where: { status: "PAID" } }),
      prisma.order.count({ where: { needsReview: true } }),
      prisma.order.count(),
      prisma.user.count(),
      prisma.product.count(),
    ]),
  ]);

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">Signed in as {session?.user.email}</p>
      </div>

      {/* What needs attention comes first */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          href="/admin/orders?status=PAID"
          icon={Truck}
          title="To ship"
          description="Paid orders waiting to be shipped."
          count={toShipCount}
          unit="order"
        />
        <DashboardCard
          href="/admin/orders?review=1"
          icon={TriangleAlert}
          title="Needs review"
          description="Orders with a problem to check."
          count={reviewCount}
          unit="order"
        />
        <DashboardCard
          href="/admin/orders"
          icon={ShoppingBag}
          title="Orders"
          description="View customer orders."
          count={orderCount}
          unit="order"
        />
        <DashboardCard
          href="/admin/users"
          icon={Users}
          title="Users"
          description="View customers and their spending."
          count={userCount}
          unit="user"
        />
        <DashboardCard
          href="/admin/products"
          icon={Package}
          title="Products"
          description="Add, edit and delete products."
          count={productCount}
          unit="product"
        />
      </div>
    </section>
  );
}
