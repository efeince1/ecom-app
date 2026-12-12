import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { onAuth0Callback } from "./on-auth0-callback";

export const auth0 = new Auth0Client({
  // Keep custom claims (like our roles) in session.user
  async beforeSessionSaved(session) {
    return session;
  },
  onCallback: onAuth0Callback,
});
