import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
};

/**
 * Shown for unknown URLs and wherever a page calls notFound(): missing products and orders,
 * orders of other customers, malformed ids. Same text in every case, so it reveals nothing.
 * A server component without client code: Next.js sends this file with every page.
 */
export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl space-y-4 py-10 text-center">
      <SearchX className="mx-auto size-12 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        The page you are looking for does not exist or is no longer available.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/#products">Browse products</Link>
        </Button>
      </div>
    </section>
  );
}
