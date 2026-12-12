import type { OrderItem, OrderStatus } from "@prisma/client";

// `satisfies` makes TypeScript check this list against the Prisma enum.
export const ORDER_STATUSES = [
  "PENDING",
  "PAID",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const satisfies readonly OrderStatus[];

/** Orders whose money we have: only these count as spending (not pending, cancelled or refunded) */
export const REVENUE_STATUSES = ["PAID", "SHIPPED", "DELIVERED"] as const satisfies readonly OrderStatus[];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Payment pending",
  PAID: "Paid",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

/** Short explanation for the customer (order detail page) */
export const ORDER_STATUS_DESCRIPTIONS: Record<OrderStatus, string> = {
  PENDING: "We are waiting for your payment to be confirmed.",
  PAID: "Payment received. We are preparing your order.",
  SHIPPED: "Your order is on its way.",
  DELIVERED: "Your order has been delivered.",
  CANCELLED: "The payment failed, so the order was cancelled.",
  REFUNDED: "This order was refunded.",
};

/** Badge variant per status (variants that exist in components/ui/badge.tsx) */
export const ORDER_STATUS_BADGE_VARIANTS = {
  PENDING: "outline",
  PAID: "secondary",
  SHIPPED: "default",
  DELIVERED: "default",
  CANCELLED: "destructive",
  REFUNDED: "outline",
} as const satisfies Record<OrderStatus, "default" | "secondary" | "destructive" | "outline">;

/**
 * Status changes an admin may make by hand: only the shipping steps.
 * Payment statuses (PENDING, PAID, CANCELLED, REFUNDED) come from Stripe webhooks only;
 * a refund is made in Stripe and the webhook sets REFUNDED.
 */
const ADMIN_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: [],
  PAID: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export function canAdminChangeStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ADMIN_TRANSITIONS[from].includes(to);
}

/** The next status an admin can set, or null when the admin can't change this order */
export function nextAdminStatus(from: OrderStatus): OrderStatus | null {
  return ADMIN_TRANSITIONS[from][0] ?? null;
}

/** For values that come from outside, e.g. a ?status= filter in the URL */
export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Total number of pieces in an order, e.g. 2 lamps + 1 mug = 3 */
export function countItems(items: Pick<OrderItem, "quantity">[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

const orderDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** "5 December 2026" */
export function formatOrderDate(date: Date): string {
  return orderDateFormat.format(date);
}

/** "507f1f77bcf86cd73f9a12c0" → "#3F9A12C0" */
export function shortOrderId(id: string) {
  return `#${id.slice(-8).toUpperCase()}`;
}
