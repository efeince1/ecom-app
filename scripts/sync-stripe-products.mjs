// One-time script: creates a Stripe Product + Price for every product in MongoDB
// that doesn't have one yet, and saves the ids back to MongoDB.
//
// Run with:
//   node --env-file=.env --env-file=.env.local scripts/sync-stripe-products.mjs

import { PrismaClient } from "@prisma/client";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  console.error("STRIPE_SECRET_KEY is missing in .env.local");
  process.exit(1);
}

const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

try {
  const products = await prisma.product.findMany();
  const toSync = products.filter((p) => !p.stripeProductId || !p.stripePriceId);

  console.log(`${products.length} products in MongoDB, ${toSync.length} need a Stripe product.`);

  for (const product of toSync) {
    const stripeProduct = await stripe.products.create(
      {
        name: product.name,
        description: product.description || undefined, // Stripe rejects empty strings
        images: product.imageUrls.slice(0, 8), // Stripe allows max 8 images
        active: product.isActive, // draft products can't be bought
        metadata: { mongoId: product.id },
        default_price_data: {
          currency: product.currency.toLowerCase(), // "EUR" → "eur"
          unit_amount: product.priceCents, // Stripe also uses cents
        },
      },
      // If the script stops halfway and runs again, Stripe returns the same product
      // instead of creating a duplicate
      { idempotencyKey: `sync-product-${product.id}` }
    );

    const priceId =
      typeof stripeProduct.default_price === "string"
        ? stripeProduct.default_price
        : stripeProduct.default_price?.id;

    await prisma.product.update({
      where: { id: product.id },
      data: { stripeProductId: stripeProduct.id, stripePriceId: priceId },
    });

    console.log(`✓ ${product.name} → ${stripeProduct.id} / ${priceId}`);
  }

  console.log("Done.");
} catch (error) {
  console.error("Sync failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
