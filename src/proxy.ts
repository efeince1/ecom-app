import { NextResponse, type NextRequest } from "next/server";
import { auth0 } from "./lib/auth0";

// Pages that require a logged-in user
const protectedRoutes = ["/profile", "/orders"];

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

  if (matches(pathname, protectedRoutes)) {
    const session = await auth0.getSession(request);

    if (!session) {
      const loginUrl = new URL("/auth/login", request.nextUrl.origin);
      loginUrl.searchParams.set("returnTo", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return authResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};