import "server-only";
import type { OrderStatus, Prisma } from "@prisma/client";
import { isOrderStatus } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import { isValidObjectId } from "@/lib/products";

export const PAGE_SIZE = 20;

export type AdminOrderFilters = {
  status: OrderStatus | null;
  needsReview: boolean;
  /** Auth0 user id (sub): only the orders of this customer */
  customer: string | null;
  page: number;
};

/** The resolved `searchParams` of a page */
export type SearchParams = Record<string, string | string[] | undefined>;

const MAX_CUSTOMER_LENGTH = 128;

/** ?page= as a positive number, 1 for anything else */
export function parsePage(page: string | string[] | undefined): number {
  // At most 6 digits: a huge number would overflow Prisma's skip
  return typeof page === "string" && /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1;
}

/**
 * Reads the filters from the URL. Anyone can type anything there, so unknown values fall back
 * to "all orders, page 1": Prisma throws on an unknown status or a negative skip.
 */
export function parseAdminOrderFilters(searchParams: SearchParams): AdminOrderFilters {
  const { status, review, customer, page } = searchParams;

  return {
    status: typeof status === "string" && isOrderStatus(status) ? status : null,
    needsReview: review === "1",
    customer:
      typeof customer === "string" && customer !== "" && customer.length <= MAX_CUSTOMER_LENGTH ? customer : null,
    page: parsePage(page),
  };
}

/** The URL of the order list with these filters (the opposite of parseAdminOrderFilters) */
export function adminOrdersHref({ status, needsReview, customer, page }: AdminOrderFilters) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (needsReview) params.set("review", "1");
  if (customer) params.set("customer", customer);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/admin/orders?${query}` : "/admin/orders";
}

/**
 * One page of the orders of ALL customers, newest first, with their email addresses.
 * Only for pages inside /admin (protected by proxy.ts and the admin layout).
 */
export async function getAdminOrders({ status, needsReview, customer, page }: AdminOrderFilters) {
  const where: Prisma.OrderWhereInput = {
    ...(status && { status }),
    ...(needsReview && { needsReview: true }),
    ...(customer && { auth0UserId: customer }),
  };

  const [orders, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        createdAt: true,
        status: true,
        amountTotal: true,
        currency: true,
        customerEmail: true,
        needsReview: true,
        items: { select: { quantity: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return { orders, total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export type AdminOrder = Awaited<ReturnType<typeof getAdminOrders>>["orders"][number];

/**
 * One order of any customer, or null (also for a malformed id, where Prisma would throw).
 * Only for pages inside /admin.
 */
export async function getAdminOrder(orderId: string) {
  if (!isValidObjectId(orderId)) return null;

  return prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      createdAt: true,
      updatedAt: true,
      status: true,
      amountTotal: true,
      currency: true,
      customerEmail: true,
      needsReview: true,
      stripePaymentIntentId: true,
      shippingName: true,
      shippingAddress: true,
      items: {
        select: { productId: true, name: true, imageUrl: true, priceCents: true, quantity: true },
      },
    },
  });
}

export type AdminOrderDetail = NonNullable<Awaited<ReturnType<typeof getAdminOrder>>>;
