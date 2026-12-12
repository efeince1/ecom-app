import "server-only";
import { prisma } from "@/lib/prisma";
import { isValidObjectId } from "@/lib/products";

/**
 * The newest orders of one customer.
 * `auth0UserId` must come from the session (session.user.sub), never from the URL or a form:
 * otherwise a customer could read someone else's orders.
 */
export async function getCustomerOrders(auth0UserId: string) {
  return prisma.order.findMany({
    where: { auth0UserId },
    orderBy: { createdAt: "desc" },
    take: 50,
    // Only what the list shows: a field that is not selected can't leak into the page
    select: {
      id: true,
      createdAt: true,
      status: true,
      amountTotal: true,
      currency: true,
      items: { select: { quantity: true } },
    },
  });
}

export type CustomerOrder = Awaited<ReturnType<typeof getCustomerOrders>>[number];

/** "507f1f77bcf86cd73f9a12c0" → "#3F9A12C0" */
export function shortOrderId(id: string) {
  return `#${id.slice(-8).toUpperCase()}`;
}

/**
 * One order of one customer, or null. The owner is part of the query, so "does not exist",
 * "belongs to someone else" and "malformed id" all look the same to the caller.
 * `auth0UserId` must come from the session (session.user.sub).
 */
export async function getCustomerOrder(auth0UserId: string, orderId: string) {
  if (!isValidObjectId(orderId)) return null;

  return prisma.order.findFirst({
    where: { id: orderId, auth0UserId },
    select: {
      id: true,
      createdAt: true,
      status: true,
      amountTotal: true,
      currency: true,
      shippingName: true,
      shippingAddress: true,
      items: {
        select: { productId: true, name: true, imageUrl: true, priceCents: true, quantity: true },
      },
    },
  });
}

export type CustomerOrderDetail = NonNullable<Awaited<ReturnType<typeof getCustomerOrder>>>;
