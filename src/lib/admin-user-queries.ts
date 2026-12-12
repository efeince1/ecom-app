import "server-only";
import type { Currency, Prisma } from "@prisma/client";
import { PAGE_SIZE, parsePage, type SearchParams } from "@/lib/admin-order-queries";
import { REVENUE_STATUSES } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export const MAX_QUERY_LENGTH = 100;

export type AdminUserFilters = {
  /** Part of an email address */
  q: string | null;
  page: number;
};

/** Reads the search and the page from the URL, where anyone can type anything */
export function parseAdminUserFilters({ q, page }: SearchParams): AdminUserFilters {
  return {
    q: (typeof q === "string" && q.trim().slice(0, MAX_QUERY_LENGTH).trim()) || null,
    page: parsePage(page),
  };
}

/** The URL of the user list with these filters (the opposite of parseAdminUserFilters) */
export function adminUsersHref({ q, page }: AdminUserFilters) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/admin/users?${query}` : "/admin/users";
}

/**
 * Prisma passes "contains" to MongoDB as a regular expression without escaping it:
 * "(" would crash the query and "." would match any character.
 */
function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * One page of all users, newest first, with their order statistics.
 * Only for pages inside /admin (protected by proxy.ts and the admin layout).
 */
export async function getAdminUsers({ q, page }: AdminUserFilters) {
  const where: Prisma.UserWhereInput = q ? { email: { contains: escapeRegex(q), mode: "insensitive" } } : {};

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      // No addresses: the list doesn't need them
      select: { id: true, auth0Id: true, email: true, name: true, createdAt: true },
    }),
    prisma.user.count({ where }),
  ]);

  // Only the orders of the users on this page, never the whole collection
  const ofThesePeople = { auth0UserId: { in: users.map((user) => user.auth0Id) } };
  const [orderCounts, spending] = await Promise.all([
    prisma.order.groupBy({ by: ["auth0UserId"], where: ofThesePeople, _count: true }),
    prisma.order.groupBy({
      by: ["auth0UserId", "currency"],
      where: { ...ofThesePeople, status: { in: [...REVENUE_STATUSES] } },
      _sum: { amountTotal: true },
      _max: { createdAt: true },
    }),
  ]);

  return {
    users: users.map((user) => {
      const paid = spending.filter((group) => group.auth0UserId === user.auth0Id);
      const paidDates = paid.flatMap((group) => group._max.createdAt ?? []);

      return {
        ...user,
        orderCount: orderCounts.find((group) => group.auth0UserId === user.auth0Id)?._count ?? 0,
        // One amount per currency: euros and pounds can't be added up
        totalSpent: paid.map((group): { currency: Currency; amount: number } => ({
          currency: group.currency,
          amount: group._sum.amountTotal ?? 0,
        })),
        /** Date of the newest paid order */
        lastOrderAt: paidDates.length > 0 ? new Date(Math.max(...paidDates.map(Number))) : null,
      };
    }),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export type AdminUser = Awaited<ReturnType<typeof getAdminUsers>>["users"][number];

/** The email of one user (for "Orders of ..."), or null when we don't know this Auth0 id */
export async function getCustomerEmail(auth0Id: string) {
  const user = await prisma.user.findUnique({ where: { auth0Id }, select: { email: true } });
  return user?.email ?? null;
}
