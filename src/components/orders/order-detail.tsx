import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { OrderStatus } from "@prisma/client";
import { OrderItems, OrderShipping } from "@/components/orders/order-sections";
import { Badge } from "@/components/ui/badge";
import type { CustomerOrderDetail } from "@/lib/order-queries";
import {
  formatOrderDate,
  ORDER_STATUS_BADGE_VARIANTS,
  ORDER_STATUS_DESCRIPTIONS,
  ORDER_STATUS_LABELS,
  shortOrderId,
} from "@/lib/orders";
import { cn } from "@/lib/utils";

const PROGRESS_STEPS: OrderStatus[] = ["PAID", "SHIPPED", "DELIVERED"];

/** Paid → Shipped → Delivered. Nothing for statuses outside this path (e.g. REFUNDED). */
function OrderProgress({ status }: { status: OrderStatus }) {
  const currentIndex = PROGRESS_STEPS.indexOf(status);
  if (currentIndex === -1) return null;

  return (
    <ol aria-label="Order progress" className="grid grid-cols-3 gap-2">
      {PROGRESS_STEPS.map((step, index) => (
        <li
          key={step}
          aria-current={index === currentIndex ? "step" : undefined}
          className={cn(
            "border-t-4 pt-2 text-sm",
            index <= currentIndex ? "border-primary" : "border-muted text-muted-foreground",
            index === currentIndex && "font-semibold"
          )}
        >
          {ORDER_STATUS_LABELS[step]}
        </li>
      ))}
    </ol>
  );
}

export function OrderDetail({ order }: { order: CustomerOrderDetail }) {
  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground max-md:min-h-11"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to my orders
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
        </p>
        <p>{ORDER_STATUS_DESCRIPTIONS[order.status]}</p>
      </header>

      <OrderProgress status={order.status} />

      <OrderItems items={order.items} amountTotal={order.amountTotal} currency={order.currency} />

      <OrderShipping name={order.shippingName} address={order.shippingAddress} />
    </article>
  );
}
