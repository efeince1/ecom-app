"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ImageOff, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckoutButton } from "@/components/cart/checkout-button";
import { QuantityInput } from "@/components/cart/quantity-input";
import { useCart } from "@/hooks/use-cart";
import { formatPrice } from "@/lib/products";
import type { CartProduct } from "@/types/cart";

type LoadResult =
  | { key: string; products: Record<string, CartProduct> }
  | { key: string; error: true };

function CartSkeleton() {
  return (
    <div className="space-y-3" role="status">
      <span className="sr-only">Loading your cart...</span>
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}

export function CartView() {
  const { items, isReady, updateQuantity, removeItem } = useCart();
  const [result, setResult] = useState<LoadResult | null>(null);

  // Changes only when products are added/removed, not when a quantity changes
  const idsKey = items
    .map((item) => item.productId)
    .sort()
    .join(",");

  useEffect(() => {
    if (!isReady || !idsKey) return;

    const controller = new AbortController();
    fetch(`/api/products?ids=${encodeURIComponent(idsKey)}`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{ products: CartProduct[] }>;
      })
      .then((data) =>
        setResult({
          key: idsKey,
          products: Object.fromEntries(
            data.products.map((product) => [product.id, product]),
          ),
        }),
      )
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        setResult({ key: idsKey, error: true });
      });

    return () => controller.abort();
  }, [idsKey, isReady]);

  if (!isReady) {
    return <CartSkeleton />;
  }

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="text-muted-foreground">Your cart is empty.</p>
        <Button asChild variant="link">
          <Link href="/">Continue shopping</Link>
        </Button>
      </div>
    );
  }

  if (!result || result.key !== idsKey) {
    return <CartSkeleton />;
  }

  if ("error" in result) {
    return (
      <p role="alert" className="text-destructive">
        Could not load your cart. Please refresh the page.
      </p>
    );
  }

  // Split into items we can sell and items that are gone or sold out
  const lines = items.map((item) => ({
    item,
    product: result.products[item.productId],
  }));
  const available = lines.filter(
    (line): line is { item: typeof line.item; product: CartProduct } =>
      line.product !== undefined && line.product.stock > 0,
  );
  const unavailable = lines.filter(
    (line) => !line.product || line.product.stock === 0,
  );

  const currencies = new Set(available.map(({ product }) => product.currency));
  const hasMixedCurrencies = currencies.size > 1;
  const hasTooMany = available.some(
    ({ item, product }) => item.quantity > product.stock,
  );
  const subtotalCents = available.reduce(
    (sum, { item, product }) => sum + product.priceCents * item.quantity,
    0,
  );
  const currency = available[0]?.product.currency;

  // Used by the checkout button in step 6
  const canCheckout =
    available.length > 0 &&
    unavailable.length === 0 &&
    !hasMixedCurrencies &&
    !hasTooMany;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        {unavailable.length > 0 && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/50 p-4 text-sm"
          >
            <p>
              {unavailable.length === 1
                ? "1 item is"
                : `${unavailable.length} items are`}{" "}
              no longer available and can&apos;t be bought.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                unavailable.forEach(({ item }) => removeItem(item.productId))
              }
            >
              Remove unavailable items
            </Button>
          </div>
        )}

        {hasMixedCurrencies && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/50 p-4 text-sm"
          >
            Your cart has products in different currencies. Please keep products
            in one currency only.
          </p>
        )}

        {available.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {available.map(({ item, product }) => {
              const isOverStock = item.quantity > product.stock;
              return (
                <li key={product.id} className="flex gap-4 p-4">
                  <Link
                    href={`/products/${product.id}`}
                    className="relative size-20 shrink-0 overflow-hidden rounded-md border bg-muted"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    {product.imageUrl ? (
                      <Image
                        src={product.imageUrl}
                        alt=""
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center">
                        <ImageOff className="size-5 text-muted-foreground" />
                      </span>
                    )}
                  </Link>

                  {/* Phones: name + remove button, then quantity + total below. From sm: one row. */}
                  <div className="grid min-w-0 flex-1 grid-cols-[1fr_auto] items-start gap-x-2 gap-y-3 sm:flex sm:items-center sm:gap-3">
                    <div className="min-w-0 space-y-1 sm:flex-1">
                      <Link
                        href={`/products/${product.id}`}
                        className="font-medium wrap-anywhere hover:underline"
                      >
                        {product.name}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {formatPrice(product.priceCents, product.currency)} each
                      </p>
                      {isOverStock && (
                        <p className="text-sm text-destructive">
                          Only {product.stock} in stock. Please lower the
                          quantity.
                        </p>
                      )}
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="-mt-2 -mr-2 sm:order-last sm:m-0"
                      onClick={() => removeItem(product.id)}
                      aria-label={`Remove ${product.name} from cart`}
                    >
                      <Trash2 className="size-4" />
                    </Button>

                    <div className="col-span-2 flex items-center justify-between gap-3">
                      <QuantityInput
                        label={`Quantity of ${product.name}`}
                        value={item.quantity}
                        max={product.stock}
                        onChange={(value) => updateQuantity(product.id, value)}
                      />
                      <p className="text-right font-semibold tabular-nums sm:w-24">
                        {formatPrice(
                          product.priceCents * item.quantity,
                          product.currency,
                        )}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <aside
        className="h-fit space-y-4 rounded-lg border p-6"
        aria-label="Order summary"
      >
        <h2 className="text-lg font-semibold">Order summary</h2>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="font-semibold tabular-nums">
            {currency ? formatPrice(subtotalCents, currency) : "—"}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Taxes and shipping are calculated at checkout.
        </p>

        <CheckoutButton items={items} disabled={!canCheckout} />
        {!canCheckout && available.length > 0 && (
          <p className="text-xs text-destructive">
            Please fix the issues above to continue.
          </p>
        )}
      </aside>
    </div>
  );
}
