import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth0 } from "@/lib/auth0";
import { AdminNav } from "@/components/admin/admin-nav";
import { PageSkeleton } from "@/components/page-skeleton";
import { isAdmin } from "@/lib/roles";

async function RequireAdmin({ children }: { children: React.ReactNode }) {
  const session = await auth0.getSession();

  if (!session) {
    redirect("/auth/login");
  }

  if (!isAdmin(session.user)) {
    redirect("/unauthorized");
  }

  return (
    <>
      <AdminNav />
      {children}
    </>
  );
}

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RequireAdmin>{children}</RequireAdmin>
    </Suspense>
  );
}
