import { auth0 } from "@/lib/auth0";
import { Navbar } from "@/components/navbar";

export async function SiteHeader() {
  const session = await auth0.getSession();
  return <Navbar user={session?.user ?? null} />;
}