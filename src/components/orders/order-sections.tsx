import Image from "next/image";
import { ImageOff } from "lucide-react";
import { formatCountry } from "@/lib/countries";
import type { CustomerOrderDetail } from "@/lib/order-queries";
import { formatPrice } from "@/lib/products";

// Shared by the customer and the admin order page. The props name the fields one by one,
// so an admin-only field can't end up on the customer page through here.

type OrderItemsProps = Pick<CustomerOrderDetail, "items" | "amountTotal" | "currency">;

export function OrderItems({ items, amountTotal, currency }: OrderItemsProps) {
  return (
    <section aria-labelledby="order-items" className="rounded-lg border">
      <h2 id="order-items" className="border-b p-4 font-semibold">
        Items
      </h2>
      <ul className="divide-y">
        {items.map((item) => (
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
        <span className="tabular-nums">{formatPrice(amountTotal, currency)}</span>
      </div>
    </section>
  );
}

type OrderShippingProps = {
  name: CustomerOrderDetail["shippingName"];
  address: CustomerOrderDetail["shippingAddress"];
};

/** Nothing when the order has no address */
export function OrderShipping({ name, address }: OrderShippingProps) {
  if (!address) return null;

  return (
    <section aria-labelledby="order-shipping" className="rounded-lg border">
      <h2 id="order-shipping" className="border-b p-4 font-semibold">
        Shipping address
      </h2>
      <address className="p-4 not-italic wrap-break-word">
        {name && <p className="font-medium">{name}</p>}
        <p>{address.line1}</p>
        {address.line2 && <p>{address.line2}</p>}
        <p>
          {address.postalCode} {address.city}
        </p>
        <p>{formatCountry(address.country)}</p>
      </address>
    </section>
  );
}
