import "server-only";
import type { NextRequest } from "next/server";
import { auth0 } from "@/lib/auth0";

type Session = NonNullable<Awaited<ReturnType<typeof auth0.getSession>>>;
type AuthedHandler = (request: NextRequest, session: Session) => Promise<Response>;

/**
 * Shared "middleware" for Route Handlers (from "Building APIs with Next.js", section 7).
 * proxy.ts redirects pages to the login page; an API answers 401 instead,
 * so the client can decide what to do.
 */
export function withAuth(handler: AuthedHandler) {
  return async (request: NextRequest) => {
    const session = await auth0.getSession();

    if (!session) {
      return Response.json({ error: "Please log in to continue." }, { status: 401 });
    }

    return handler(request, session);
  };
}
