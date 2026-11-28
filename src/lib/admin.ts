import "server-only";
import { auth0 } from "@/lib/auth0";
import { isAdmin } from "@/lib/roles";

/**
 * Returns the session if the current user is an admin, otherwise null.
 * Every admin Server Action must call this first:
 * actions are public endpoints, page protection alone is not enough.
 */
export async function getAdminSession() {
  const session = await auth0.getSession();
  if (!session || !isAdmin(session.user)) {
    return null;
  }
  return session;
}