import { NextResponse, type NextRequest } from "next/server";
import { auth0 } from "./lib/auth0";
import { isAdmin } from "./lib/roles";

// Pages that require a logged-in user
const protectedRoutes = ["/profile", "/orders"];
// Pages that require an admin user
const adminRoutes = ["/admin"];

function matches(pathname: string, routes: string[]) {
  return routes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export async function proxy(request: NextRequest) {
  const authResponse = await auth0.middleware(request);
  const { pathname } = request.nextUrl;

  // Let Auth0 handle its own routes (/auth/login, /auth/callback, ...)
  if (pathname.startsWith("/auth")) {
    return authResponse;
  }

  const needsUser = matches(pathname, protectedRoutes);
  const needsAdmin = matches(pathname, adminRoutes);

  if (needsUser || needsAdmin) {
    const session = await auth0.getSession(request);

    if (!session) {
      const loginUrl = new URL("/auth/login", request.nextUrl.origin);
      loginUrl.searchParams.set("returnTo", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (needsAdmin && !isAdmin(session.user)) {
      return NextResponse.redirect(new URL("/unauthorized", request.nextUrl.origin));
    }
  }

  return authResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};