"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingCart, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ModeToggle } from "@/components/mode-toggle";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/cart", label: "Cart" },
  { href: "/admin", label: "Admin" },
];

export function Navbar() {
  const pathname = usePathname();
  const cartCount = 0; // TODO: will come from the cart later

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <Store className="size-6" aria-hidden="true" />
          MiniCommerce
        </Link>

        {/* Desktop links */}
        <ul className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const isActive = pathname === link.href;
            return (
              <li key={link.href}>
                <Button asChild variant="ghost" className={cn(isActive && "bg-accent")}>
                  <Link href={link.href} aria-current={isActive ? "page" : undefined}>
                    {link.label}
                  </Link>
                </Button>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-1">
          {/* Cart icon with item count */}
          <Button asChild variant="ghost" size="icon" className="relative">
            <Link href="/cart" aria-label={`Cart, ${cartCount} items`}>
              <ShoppingCart className="size-5" />
              <Badge className="absolute -top-1 -right-1 h-5 min-w-5 rounded-full px-1 text-xs">
                {cartCount}
              </Badge>
            </Link>
          </Button>

          <ModeToggle />

          {/* Auth0 routes need a full page load, so use <a>, not <Link> */}
          <Button asChild className="hidden md:inline-flex">
            <a href="/auth/login">Login</a>
          </Button>

          {/* Mobile menu */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <ul className="flex flex-col gap-1 px-4">
                {links.map((link) => (
                  <li key={link.href}>
                    <SheetClose asChild>
                      <Link
                        href={link.href}
                        className={cn(
                          "block rounded-md px-3 py-2 hover:bg-accent",
                          pathname === link.href && "bg-accent font-medium"
                        )}
                      >
                        {link.label}
                      </Link>
                    </SheetClose>
                  </li>
                ))}
                <li className="mt-2">
                  <Button asChild className="w-full">
                    <a href="/auth/login">Login</a>
                  </Button>
                </li>
              </ul>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}