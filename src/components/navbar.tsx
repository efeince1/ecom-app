"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUser, LogOut, Menu, ShoppingCart, Store, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ModeToggle } from "@/components/mode-toggle";
import { useCart } from "@/hooks/use-cart";
import { ariaCurrent, isActiveLink } from "@/lib/nav";
import { cn } from "@/lib/utils";

type NavUser = { name?: string; email?: string };

type NavbarProps = { user: NavUser | null; isAdmin: boolean };

const links = [
  { href: "/", label: "Home" },
  { href: "/cart", label: "Cart" },
  { href: "/orders", label: "My orders", userOnly: true },
  { href: "/admin", label: "Admin", adminOnly: true },
];

export function Navbar({ user, isAdmin }: NavbarProps) {
  const pathname = usePathname();
  const { totalQuantity: cartCount } = useCart();
  const displayName = user?.name ?? user?.email ?? "Account";
  const visibleLinks = links.filter(
    (link) => (!link.userOnly || user) && (!link.adminOnly || isAdmin)
  );

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-lg font-bold">
          <Store className="size-6" aria-hidden="true" />
          MiniCommerce
        </Link>

        {/* Desktop links */}
        <ul className="hidden items-center gap-1 md:flex">
          {visibleLinks.map((link) => {
            const isActive = isActiveLink(pathname, link.href);
            return (
              <li key={link.href}>
                <Button asChild variant="ghost" className={cn(isActive && "bg-accent")}>
                  <Link href={link.href} aria-current={ariaCurrent(pathname, link.href)}>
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
              {cartCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 min-w-5 rounded-full px-1 text-xs">
                  {cartCount}
                </Badge>
              )}
            </Link>
          </Button>

          <ModeToggle />

          {/* Desktop auth (Auth0 routes need <a>, not <Link>) */}
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2">
                    <CircleUser className="size-5" aria-hidden="true" />
                    <span className="max-w-40 truncate">{displayName}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile">
                      <UserRound className="size-4" /> Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href="/auth/logout">
                      <LogOut className="size-4" /> Logout
                    </a>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button asChild variant="ghost">
                  <a href="/auth/login">Login</a>
                </Button>
                <Button asChild>
                  <a href="/auth/login?screen_hint=signup">Sign up</a>
                </Button>
              </>
            )}
          </div>

          {/* Mobile menu */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>{user ? displayName : "Menu"}</SheetTitle>
              </SheetHeader>
              <ul className="flex flex-col gap-1 px-4">
                {visibleLinks.map((link) => (
                  <li key={link.href}>
                    <SheetClose asChild>
                      <Link
                        href={link.href}
                        aria-current={ariaCurrent(pathname, link.href)}
                        className={cn(
                          "flex min-h-11 items-center rounded-md px-3 hover:bg-accent",
                          isActiveLink(pathname, link.href) && "bg-accent font-medium"
                        )}
                      >
                        {link.label}
                      </Link>
                    </SheetClose>
                  </li>
                ))}

                {user ? (
                  <>
                    <li>
                      <SheetClose asChild>
                        <Link href="/profile" className="flex min-h-11 items-center rounded-md px-3 hover:bg-accent">
                          Profile
                        </Link>
                      </SheetClose>
                    </li>
                    <li className="mt-2">
                      <Button asChild variant="outline" className="w-full">
                        <a href="/auth/logout">Logout</a>
                      </Button>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="mt-2">
                      <Button asChild variant="outline" className="w-full">
                        <a href="/auth/login">Login</a>
                      </Button>
                    </li>
                    <li>
                      <Button asChild className="w-full">
                        <a href="/auth/login?screen_hint=signup">Sign up</a>
                      </Button>
                    </li>
                  </>
                )}
              </ul>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}