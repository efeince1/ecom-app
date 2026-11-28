import { auth0 } from "./auth0";
import { prisma } from "./prisma";
import { isAdmin } from "./roles";

/**
 * Returns the database user for the current Auth0 session,
 * creating or updating it from the session claims. Returns null when logged out.
 */
export async function getCurrentUser() {
  const session = await auth0.getSession();
  if (!session) return null;

  const { sub, email, name } = session.user;
  const role = isAdmin(session.user) ? "admin" : "customer";

  return prisma.user.upsert({
    where: { auth0Id: sub },
    create: { auth0Id: sub, email: email ?? "", name, role },
    update: { email: email ?? "", name, role },
  });
}
