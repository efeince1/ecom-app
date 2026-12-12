import { getCustomerOrderBySession } from "@/lib/order-queries";
import { withAuth } from "@/lib/with-auth";

/**
 * GET /api/orders/by-session?session_id=cs_...
 * Returns: { order: { id, status } | null }, null while the webhook has not saved the order yet
 *
 * The success page polls this. It is a route and not a server action on purpose: Auth0 renews the
 * session cookie on every request, and a cookie change during an action makes Next.js render the
 * whole page again (which calls Stripe).
 */
export const GET = withAuth(async (request, session) => {
  const sessionId = request.nextUrl.searchParams.get("session_id") ?? "";
  // Whose order it is comes from the session, never from the request
  const order = await getCustomerOrderBySession(session.user.sub, sessionId);

  return Response.json({ order }, { headers: { "Cache-Control": "no-store" } });
});
