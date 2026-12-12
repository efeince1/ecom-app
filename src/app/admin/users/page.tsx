import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { AdminUserTable } from "@/components/admin/admin-user-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminUsersHref, getAdminUsers, MAX_QUERY_LENGTH, parseAdminUserFilters } from "@/lib/admin-user-queries";

// Protected by proxy.ts and the admin layout, like every page in this folder
export const metadata: Metadata = {
  title: "Users",
};

type AdminUsersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** A GET form: the search ends up in the URL, also without JavaScript */
function UserSearch({ q }: { q: string | null }) {
  return (
    // The key resets the input when the search changes through a link (Clear, back button)
    <Form key={q} action="/admin/users" role="search" className="flex max-w-md flex-wrap items-end gap-2">
      <div className="min-w-0 flex-1 space-y-2">
        <Label htmlFor="user-search">Search by email</Label>
        <Input id="user-search" name="q" type="search" defaultValue={q ?? ""} maxLength={MAX_QUERY_LENGTH} />
      </div>
      <Button type="submit">Search</Button>
      {q && (
        <Button asChild variant="outline">
          <Link href="/admin/users">Clear</Link>
        </Button>
      )}
    </Form>
  );
}

async function Users({ searchParams }: AdminUsersPageProps) {
  const filters = parseAdminUserFilters(await searchParams);
  const { users, total, pageCount } = await getAdminUsers(filters);

  // e.g. an old link to page 3 when there are only 2 pages left
  if (filters.page > pageCount) {
    redirect(adminUsersHref({ ...filters, page: pageCount }));
  }

  return (
    <>
      <UserSearch q={filters.q} />
      <p className="text-sm text-muted-foreground">
        {total} {total === 1 ? "user" : "users"}
      </p>
      <AdminUserTable users={users} />
      <AdminPagination
        page={filters.page}
        pageCount={pageCount}
        hrefForPage={(page) => adminUsersHref({ ...filters, page })}
      />
    </>
  );
}

function UsersSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading users...</span>
      <div className="h-14 w-full max-w-md animate-pulse rounded-md bg-muted" />
      <div className="h-5 w-20 animate-pulse rounded-md bg-muted" />
      <div className="h-64 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

export default function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Users</h1>

      {/* Reading searchParams is dynamic: cacheComponents needs a Suspense boundary */}
      <Suspense fallback={<UsersSkeleton />}>
        <Users searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
