import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ImageOff } from "lucide-react";
import type { OrderStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import type { CustomerOrderDetail } from "@/lib/order-queries";
import {
  formatOrderDate,
  ORDER_STATUS_BADGE_VARIANTS,
  ORDER_STATUS_DESCRIPTIONS,
  ORDER_STATUS_LABELS,
  shortOrderId,
} from "@/lib/orders";
import { formatPrice } from "@/lib/products";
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
  const { currency, shippingAddress: address } = order;

  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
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

      <section aria-labelledby="order-items" className="rounded-lg border">
        <h2 id="order-items" className="border-b p-4 font-semibold">
          Items
        </h2>
        <ul className="divide-y">
          {order.items.map((item) => (
            // No link to the product: it may have been deleted since
            <li key={item.productId} className="flex items-center gap-4 p-4">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-md border bg-muted">
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt="" fill sizes="64px" className="object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    <ImageOff className="size-6 text-muted-foreground" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium wrap-break-word">{item.name}</p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {item.quantity} × {formatPrice(item.priceCents, currency)}
                </p>
              </div>
              <p className="tabular-nums">{formatPrice(item.priceCents * item.quantity, currency)}</p>
            </li>
          ))}
        </ul>
        <div className="flex justify-between gap-4 border-t p-4 font-semibold">
          <span>Total</span>
          {/* What Stripe charged, not a sum of the items (discounts, shipping costs) */}
          <span className="tabular-nums">{formatPrice(order.amountTotal, currency)}</span>
        </div>
      </section>

      {address && (
        <section aria-labelledby="order-shipping" className="rounded-lg border">
          <h2 id="order-shipping" className="border-b p-4 font-semibold">
            Shipping address
          </h2>
          <address className="p-4 not-italic wrap-break-word">
            {order.shippingName && <p className="font-medium">{order.shippingName}</p>}
            <p>{address.line1}</p>
            {address.line2 && <p>{address.line2}</p>}
            <p>
              {address.postalCode} {address.city}
            </p>
            <p>{address.country}</p>
          </address>
        </section>
      )}
    </article>
  );
}
