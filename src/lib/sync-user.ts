import type { SessionData } from "@auth0/nextjs-auth0/types";
import { prisma } from "./prisma";
import { isAdmin } from "./roles";

/**
 * Creates or updates the database user of an Auth0 session: the only place that creates users.
 * Called on every login (auth0.ts) and by getCurrentUser(). It has its own file because
 * user.ts imports auth0.ts, which needs this function too.
 */
export async function syncUserFromSession({ user }: Pick<SessionData, "user">) {
  const { sub, email, name } = user;
  const role = isAdmin(user) ? "admin" : "customer";

  return prisma.user.upsert({
    where: { auth0Id: sub },
    // First login: start the profile with what Auth0 knows
    create: { auth0Id: sub, email: email ?? "", name, role },
    // Later logins: only the role follows Auth0.
    // Name and contact email belong to the profile form (updateProfile).
    update: { role },
  });
}
