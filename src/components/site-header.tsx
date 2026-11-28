import { auth0 } from "@/lib/auth0";
import { isAdmin } from "@/lib/roles";
import { Navbar } from "@/components/navbar";

export async function SiteHeader() {
  const session = await auth0.getSession();
  const user = session?.user ?? null;

  return <Navbar user={user} isAdmin={isAdmin(user)} />;
}