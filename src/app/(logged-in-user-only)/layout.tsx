import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth0 } from "@/lib/auth0";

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
    <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
      <RequireUser>{children}</RequireUser>
    </Suspense>
  );
}