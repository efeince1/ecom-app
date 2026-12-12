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

/**
 * The order the webhook made from a Checkout Session, or null while it is not saved yet.
 * The session id is in the URL (and browser history), so the owner is part of the query here too.
 */
export async function getCustomerOrderBySession(auth0UserId: string, stripeSessionId: string) {
  if (!stripeSessionId.startsWith("cs_")) return null;

  return prisma.order.findFirst({
    where: { stripeSessionId, auth0UserId },
    select: { id: true, status: true },
  });
}

export type OrderForSession = NonNullable<Awaited<ReturnType<typeof getCustomerOrderBySession>>>;
