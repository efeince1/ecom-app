import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { shortOrderId, type CustomerOrder } from "@/lib/order-queries";
import { countItems, ORDER_STATUS_BADGE_VARIANTS, ORDER_STATUS_LABELS } from "@/lib/orders";
import { formatPrice } from "@/lib/products";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function OrderList({ orders }: { orders: CustomerOrder[] }) {
  if (orders.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">You have no orders yet.</p>
        <Button asChild>
          <Link href="/">Browse products</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {orders.map((order) => {
        const itemCount = countItems(order.items);

        return (
          <li key={order.id}>
            {/* Two columns on small screens, one row from md up */}
            <Link
              href={`/orders/${order.id}`}
              className="grid grid-cols-2 items-center gap-x-4 gap-y-2 rounded-lg border p-4 transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none md:grid-cols-[7rem_1fr_9rem_5rem_8rem]"
            >
              <p className="font-medium tabular-nums">{shortOrderId(order.id)}</p>
              <p className="text-right text-sm text-muted-foreground md:text-left">
                <time dateTime={order.createdAt.toISOString()}>{dateFormat.format(order.createdAt)}</time>
              </p>
              <div>
                <Badge variant={ORDER_STATUS_BADGE_VARIANTS[order.status]}>
                  {ORDER_STATUS_LABELS[order.status]}
                </Badge>
              </div>
              <p className="text-right text-sm text-muted-foreground">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </p>
              <p className="col-span-2 text-right font-semibold tabular-nums md:col-span-1">
                {formatPrice(order.amountTotal, order.currency)}
              </p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
