import type { OnCallbackHook } from "@auth0/nextjs-auth0/types";
import { NextResponse } from "next/server";
import { syncUserFromSession } from "./sync-user";

/**
 * Runs when Auth0 sends the user back after the login page. The responses are the SDK's defaults;
 * our addition is saving the user, so that admins also see customers who never opened /profile.
 */
export const onAuth0Callback: OnCallbackHook = async (error, { appBaseUrl, returnTo }, session) => {
  if (error) {
    return new NextResponse(error.message, { status: 500 });
  }

  if (session) {
    try {
      await syncUserFromSession(session);
    } catch (syncError) {
      // The login must still work without our database; the next login tries again.
      // Only the error type is logged: Prisma messages can contain the user's data.
      console.error("Saving the user after login failed:", syncError instanceof Error ? syncError.name : "unknown error");
    }
  }

  if (!appBaseUrl) {
    throw new Error("appBaseUrl could not be resolved for the callback redirect.");
  }

  // The SDK only accepts a returnTo on our own site
  return NextResponse.redirect(new URL(returnTo || "/", appBaseUrl));
};
