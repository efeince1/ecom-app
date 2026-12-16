"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ariaCurrent, isActiveLink } from "@/lib/nav";
import { cn } from "@/lib/utils";

// A detail page belongs to its section; the dashboard is only /admin itself
const links = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/products", label: "Products" },
];

/** Links between the admin sections, shown on every page in /admin */
export function AdminNav() {
  const pathname = usePathname();

  return (
    // The padding keeps the focus ring visible inside the scroll area
    <nav aria-label="Admin" className="-mx-1 mb-6 overflow-x-auto border-b p-1">
      <ul className="flex w-max gap-1">
        {links.map(({ href, label, exact }) => {
          const isActive = isActiveLink(pathname, href, { exact });
          return (
            <li key={href}>
              <Button asChild variant="ghost" size="sm" className={cn("max-md:h-11", isActive && "bg-accent")}>
                <Link href={href} aria-current={ariaCurrent(pathname, href, { exact })}>
                  {label}
                </Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
