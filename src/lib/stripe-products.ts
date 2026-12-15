import "server-only";
import type { Currency } from "@prisma/client";
import { getStripe } from "@/lib/stripe";

const MAX_STRIPE_IMAGES = 8; // Stripe accepts at most 8 product images

export type StripeProductInput = {
  name: string;
  description: string;
  imageUrls: string[];
  isActive: boolean;
  priceCents: number;
  currency: Currency;
};

function productFields(input: StripeProductInput) {
  return {
    name: input.name,
    description: input.description,
    images: input.imageUrls.slice(0, MAX_STRIPE_IMAGES),
    active: input.isActive, // draft products can't be bought
  };
}

export type CreateStripeProductOptions = {
  /**
   * Sent as Stripe's Idempotency-Key (kept by Stripe for 24 hours): a repeated call with
   * the same key and the same data returns the first product instead of creating another.
   * The admin form does not use it; the catalog seed script does.
   */
  idempotencyKey?: string;
};

/** Creates a Stripe Product with a default Price. */
export async function createStripeProduct(input: StripeProductInput, options: CreateStripeProductOptions = {}) {
  const params = {
    ...productFields(input),
    default_price_data: {
      currency: input.currency.toLowerCase(), // "EUR" → "eur"
      unit_amount: input.priceCents, // Stripe uses the smallest unit too
    },
  };
  const product = options.idempotencyKey
    ? await getStripe().products.create(params, { idempotencyKey: options.idempotencyKey })
    : await getStripe().products.create(params);

  const stripePriceId =
    typeof product.default_price === "string" ? product.default_price : product.default_price?.id;

  if (!stripePriceId) {
    throw new Error("Stripe did not return a default price");
  }

  return { stripeProductId: product.id, stripePriceId };
}

/** Stores our MongoDB id on the Stripe product, so it's easy to find in the dashboard. */
export async function linkStripeProduct(stripeProductId: string, mongoId: string) {
  await getStripe().products.update(stripeProductId, { metadata: { mongoId } });
}

/**
 * Updates the Stripe Product. Prices can't change in Stripe, so when the amount or
 * currency changes we create a new Price and make it the default.
 * The old price is NOT archived here: call archiveStripePrice after the DB is updated.
 */
export async function updateStripeProduct(
  stripeProductId: string,
  currentPriceId: string,
  input: StripeProductInput,
  priceChanged: boolean
): Promise<{ stripePriceId: string; replacedPriceId: string | null }> {
  if (!priceChanged) {
    await getStripe().products.update(stripeProductId, productFields(input));
    return { stripePriceId: currentPriceId, replacedPriceId: null };
  }

  const newPrice = await getStripe().prices.create({
    product: stripeProductId,
    currency: input.currency.toLowerCase(),
    unit_amount: input.priceCents,
  });

  try {
    await getStripe().products.update(stripeProductId, {
      ...productFields(input),
      default_price: newPrice.id,
    });
  } catch (error) {
    // Don't leave an unused active price behind
    await getStripe().prices.update(newPrice.id, { active: false }).catch(() => {});
    throw error;
  }

  return { stripePriceId: newPrice.id, replacedPriceId: currentPriceId };
}

/** Undo a price change: make the old price the default again and archive the new one. */
export async function rollbackStripePrice(stripeProductId: string, oldPriceId: string, newPriceId: string) {
  await getStripe().products.update(stripeProductId, { default_price: oldPriceId });
  await getStripe().prices.update(newPriceId, { active: false });
}

export async function archiveStripePrice(stripePriceId: string) {
  await getStripe().prices.update(stripePriceId, { active: false });
}

/** Archives the product and its price (Stripe doesn't allow deleting products with prices). */
export async function archiveStripeProduct(stripeProductId: string, stripePriceId: string) {
  await getStripe().products.update(stripeProductId, { active: false });

  try {
    await getStripe().prices.update(stripePriceId, { active: false });
  } catch {
    // A product's default price must stay active: remove it as default, then archive it
    await getStripe().products.update(stripeProductId, { default_price: "" });
    await getStripe().prices.update(stripePriceId, { active: false });
  }
}