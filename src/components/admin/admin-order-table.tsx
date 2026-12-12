import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { AdminOrder } from "@/lib/admin-order-queries";
import {
  countItems,
  formatOrderDate,
  ORDER_STATUS_BADGE_VARIANTS,
  ORDER_STATUS_LABELS,
  shortOrderId,
} from "@/lib/orders";
import { formatPrice } from "@/lib/products";

function OrderBadges({ order }: { order: AdminOrder }) {
  return (
    <div className="flex flex-wrap gap-1">
      <Badge variant={ORDER_STATUS_BADGE_VARIANTS[order.status]}>{ORDER_STATUS_LABELS[order.status]}</Badge>
      {order.needsReview && (
        <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100">Review</Badge>
      )}
    </div>
  );
}

function OrderDate({ date }: { date: Date }) {
  return <time dateTime={date.toISOString()}>{formatOrderDate(date)}</time>;
}

/** A table from md up, one card per order on small screens (CSS shows only one of them) */
export function AdminOrderTable({ orders }: { orders: AdminOrder[] }) {
  if (orders.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="text-muted-foreground">No orders match this filter.</p>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-3 md:hidden">
        {orders.map((order) => {
          const itemCount = countItems(order.items);
          return (
            <li key={order.id}>
              <Link
                href={`/admin/orders/${order.id}`}
                className="block space-y-2 rounded-lg border p-4 transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="font-medium tabular-nums">{shortOrderId(order.id)}</p>
                  <p className="text-sm text-muted-foreground">
                    <OrderDate date={order.createdAt} />
                  </p>
                </div>
                <p className="text-sm break-all">{order.customerEmail}</p>
                <OrderBadges order={order} />
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm text-muted-foreground">
                    {itemCount} {itemCount === 1 ? "item" : "items"}
                  </p>
                  <p className="font-semibold tabular-nums">{formatPrice(order.amountTotal, order.currency)}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Orders of all customers, newest first</caption>
          <thead className="border-b bg-muted/50 text-left">
            <tr>
              <th scope="col" className="p-3 font-medium">Order</th>
              <th scope="col" className="p-3 font-medium">Date</th>
              <th scope="col" className="p-3 font-medium">Customer email</th>
              <th scope="col" className="p-3 text-right font-medium">Items</th>
              <th scope="col" className="p-3 text-right font-medium">Total</th>
              <th scope="col" className="p-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b last:border-0">
                <td className="p-3">
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="rounded-sm font-medium tabular-nums underline underline-offset-4 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {shortOrderId(order.id)}
                  </Link>
                </td>
                <td className="p-3 whitespace-nowrap">
                  <OrderDate date={order.createdAt} />
                </td>
                <td className="p-3 break-all">{order.customerEmail}</td>
                <td className="p-3 text-right tabular-nums">{countItems(order.items)}</td>
                <td className="p-3 text-right whitespace-nowrap tabular-nums">
                  {formatPrice(order.amountTotal, order.currency)}
                </td>
                <td className="p-3">
                  <OrderBadges order={order} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
