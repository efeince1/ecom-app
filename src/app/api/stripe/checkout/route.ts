import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isValidObjectId } from "@/lib/products";
import { SHIPPING_COUNTRIES } from "@/lib/shipping";
import { getStripe } from "@/lib/stripe";
import { withAuth } from "@/lib/with-auth";

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().refine(isValidObjectId, "Invalid product id"),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "Your cart is empty.")
    .max(50),
});

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

/**
 * POST /api/stripe/checkout
 * Body: { items: [{ productId, quantity }] }
 * Returns: { url } of the Stripe-hosted checkout page
 */
export const POST = withAuth(async (request, session) => {
  // 1. Validate the body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request body.", 400);
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Your cart is not valid. Please refresh the page.", 400);
  }

  // 2. Merge lines of the same product
  const quantities = new Map<string, number>();
  for (const { productId, quantity } of parsed.data.items) {
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }

  // 3. Load products from the DB: prices and stock never come from the browser
  const products = await prisma.product.findMany({
    where: { id: { in: [...quantities.keys()] }, isActive: true },
    select: { id: true, name: true, stock: true, currency: true, stripePriceId: true },
  });

  if (products.length !== quantities.size) {
    return jsonError("Some products are no longer available. Please review your cart.", 409);
  }

  for (const product of products) {
    const quantity = quantities.get(product.id) ?? 0;
    if (quantity > product.stock) {
      return jsonError(`Only ${product.stock} of "${product.name}" in stock. Please update your cart.`, 409);
    }
  }

  if (new Set(products.map((product) => product.currency)).size > 1) {
    return jsonError("Products in different currencies can't be paid together.", 400);
  }

  // 4. Create the Stripe Checkout Session
  const baseUrl = process.env.APP_BASE_URL;

  try {
    const checkoutSession = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: products.map((product) => ({
        price: product.stripePriceId, // Stripe charges the amount stored on this Price
        quantity: quantities.get(product.id) ?? 1,
      })),
      shipping_address_collection: { allowed_countries: [...SHIPPING_COUNTRIES] },
      customer_email: session.user.email,
      metadata: { auth0UserId: session.user.sub }, // who paid (used on the success page)
      success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/cart?checkout=canceled`,
    });

    if (!checkoutSession.url) {
      throw new Error("Stripe returned no checkout URL");
    }

    return Response.json({ url: checkoutSession.url });
  } catch (error) {
    console.error("Creating the Checkout Session failed", error);
    return jsonError("Could not start the payment. Please try again.", 502);
  }
});
