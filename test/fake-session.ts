import type { auth0 } from '@/lib/auth0'
import { ROLES_CLAIM } from '@/lib/roles'

// The real session type, taken from auth0.getSession() (same trick as in with-auth.ts)
export type Session = NonNullable<Awaited<ReturnType<typeof auth0.getSession>>>

/** A logged-in Auth0 session with the given roles. `user` overrides single fields. */
export function fakeSession(roles: string[] = [], user: Record<string, unknown> = {}): Session {
  return {
    user: {
      sub: 'auth0|123',
      email: 'user@example.com',
      name: 'Test User',
      [ROLES_CLAIM]: roles,
      ...user,
    },
  } as unknown as Session
}
