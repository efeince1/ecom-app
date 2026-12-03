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
    // First login: start the profile with what Auth0 knows
    create: { auth0Id: sub, email: email ?? "", name, role },
    // Later visits: only the role follows Auth0.
    // Name and contact email belong to the profile form (updateProfile).
    update: { role },
  });
}
