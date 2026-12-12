import { auth0 } from "./auth0";
import { syncUserFromSession } from "./sync-user";

/**
 * Returns the database user for the current Auth0 session,
 * creating or updating it from the session claims. Returns null when logged out.
 */
export async function getCurrentUser() {
  const session = await auth0.getSession();
  if (!session) return null;

  return syncUserFromSession(session);
}
