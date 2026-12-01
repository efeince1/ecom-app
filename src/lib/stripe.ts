import "server-only";
import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * The Stripe client, created on first use.
 * Not created at import time, so `next build` works without STRIPE_SECRET_KEY
 * (e.g. Vercel preview builds); a missing key only fails when Stripe is called.
 */
export function getStripe(): Stripe {
  if (!client) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error("STRIPE_SECRET_KEY is not set. Add it to .env.local.");
    }
    client = new Stripe(secretKey);
  }
  return client;
}
