import type Stripe from "stripe";

type AllowedCountry = Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry;

/**
 * Countries we ship to. Stripe Checkout shows and validates the address form for these only.
 * The shop sells in EUR, GBP and TRY.
 */
export const SHIPPING_COUNTRIES = [
  "TR",
  "GB",
  "DE",
  "NL",
  "FR",
  "BE",
  "AT",
  "IT",
  "ES",
  "SE",
] as const satisfies readonly AllowedCountry[];
