import { Package, ShoppingBag } from "lucide-react";
import { auth0 } from "@/lib/auth0";

const sections = [
  { title: "Products", description: "Add, edit and delete products.", icon: Package },
  { title: "Orders", description: "View customer orders.", icon: ShoppingBag },
];

export default async function AdminPage() {
  const session = await auth0.getSession();

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">Signed in as {session?.user.email}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map(({ title, description, icon: Icon }) => (
          <div key={title} className="rounded-lg border p-6">
            <Icon className="mb-3 size-6" aria-hidden="true" />
            <h2 className="font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
            <p className="mt-2 text-xs text-muted-foreground">Coming soon</p>
          </div>
        ))}
      </div>
    </section>
  );
}
