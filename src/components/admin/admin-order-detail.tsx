import Link from "next/link";
import { ArrowLeft, ExternalLink, TriangleAlert } from "lucide-react";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { OrderItems, OrderShipping } from "@/components/orders/order-sections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminOrderDetail as Order } from "@/lib/admin-order-queries";
import {
  formatOrderDate,
  ORDER_STATUS_BADGE_VARIANTS,
  ORDER_STATUS_LABELS,
  shortOrderId,
} from "@/lib/orders";

export function AdminOrderDetail({ order }: { order: Order }) {
  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground max-md:min-h-11"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to orders
      </Link>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Order {shortOrderId(order.id)}</h1>
          <Badge variant={ORDER_STATUS_BADGE_VARIANTS[order.status]}>
            {ORDER_STATUS_LABELS[order.status]}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          <time dateTime={order.createdAt.toISOString()}>{formatOrderDate(order.createdAt)}</time>
          {" · Last updated "}
          <time dateTime={order.updatedAt.toISOString()}>{formatOrderDate(order.updatedAt)}</time>
        </p>
        <p className="break-all">
          Customer:{" "}
          <a href={`mailto:${order.customerEmail}`} className="underline underline-offset-4">
            {order.customerEmail}
          </a>
        </p>
      </header>

      {order.needsReview && (
        <p className="flex gap-3 rounded-lg border border-amber-300 bg-amber-100 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-900 dark:text-amber-100">
          <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
          This order needs a review: check stock, refunds and disputes in Stripe.
        </p>
      )}

      <div className="flex flex-wrap items-start gap-y-3">
        <OrderStatusForm orderId={order.id} status={order.status} />
        {order.stripePaymentIntentId && (
          <Button asChild variant="outline">
            {/* Test mode dashboard: refunds are made there, the webhook updates the order */}
            <a
              href={`https://dashboard.stripe.com/test/payments/${order.stripePaymentIntentId}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in Stripe <ExternalLink className="size-4" aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </Button>
        )}
      </div>

      <OrderItems items={order.items} amountTotal={order.amountTotal} currency={order.currency} />

      <OrderShipping name={order.shippingName} address={order.shippingAddress} />
    </article>
  );
}
