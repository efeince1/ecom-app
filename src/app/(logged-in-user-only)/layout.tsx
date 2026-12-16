import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth0 } from "@/lib/auth0";
import { PageSkeleton } from "@/components/page-skeleton";

async function RequireUser({ children }: { children: React.ReactNode }) {
  const session = await auth0.getSession();

  if (!session) {
    redirect("/auth/login");
  }

  return <>{children}</>;
}

export default function LoggedInUserLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RequireUser>{children}</RequireUser>
    </Suspense>
  );
}