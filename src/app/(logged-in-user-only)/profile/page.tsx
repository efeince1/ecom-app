import { auth0 } from "@/lib/auth0";

export default async function ProfilePage() {
  const session = await auth0.getSession();

  return (
    <section className="space-y-2">
      <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
      <p className="text-muted-foreground">Logged in as {session?.user.email}</p>
    </section>
  );
}
