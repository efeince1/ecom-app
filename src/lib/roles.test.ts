import { getRoles, isAdmin, ROLES_CLAIM } from '@/lib/roles'

// A user object as Auth0 puts it in session.user, with the given roles claim
function userWithRoles(roles: unknown): Record<string, unknown> {
  return { sub: 'auth0|123', email: 'user@example.com', [ROLES_CLAIM]: roles }
}

describe('ROLES_CLAIM', () => {
  it('matches the claim name set by the Auth0 Action', () => {
    // If this changes, the Auth0 post-login Action must change too:
    // otherwise nobody is an admin anymore.
    expect(ROLES_CLAIM).toBe('https://minicommerce.app/roles')
  })
})

describe('getRoles', () => {
  it('returns the roles from our roles claim', () => {
    expect(getRoles(userWithRoles(['admin', 'customer']))).toEqual(['admin', 'customer'])
  })

  it('returns an empty list when there is no user', () => {
    expect(getRoles(null)).toEqual([])
    expect(getRoles(undefined)).toEqual([])
  })

  it('returns an empty list when the user has no roles claim', () => {
    expect(getRoles({ sub: 'auth0|123' })).toEqual([])
  })

  it.each<[string, unknown]>([
    ['a plain string', 'admin'],
    ['an object', { admin: true }],
    ['a number', 1],
    ['a boolean', true],
  ])('returns an empty list when the claim is %s instead of an array', (_label, claim) => {
    expect(getRoles(userWithRoles(claim))).toEqual([])
  })

  it('keeps only the string values', () => {
    expect(getRoles(userWithRoles(['admin', 1, null, { role: 'admin' }, 'customer']))).toEqual([
      'admin',
      'customer',
    ])
  })

  it('ignores roles stored under a different claim name', () => {
    expect(getRoles({ roles: ['admin'] })).toEqual([])
    expect(getRoles({ 'https://other-app.com/roles': ['admin'] })).toEqual([])
  })
})

describe('isAdmin', () => {
  it.each<[string, unknown]>([
    ['an admin', ['admin']],
    ['a superadmin', ['superadmin']],
    ['an admin who also has other roles', ['customer', 'admin']],
  ])('returns true for %s', (_label, roles) => {
    expect(isAdmin(userWithRoles(roles))).toBe(true)
  })

  it.each<[string, unknown]>([
    ['a customer', ['customer']],
    ['a user with an empty roles list', []],
    ['roles sent as a plain string', 'admin'],
    ['a different capitalization', ['Admin']],
    ['a role with extra spaces', [' admin ']],
    ['a role that only starts with "admin"', ['administrator']],
    ['a role that only contains "admin"', ['not-admin']],
  ])('returns false for %s', (_label, roles) => {
    expect(isAdmin(userWithRoles(roles))).toBe(false)
  })

  it('returns false when nobody is logged in', () => {
    expect(isAdmin(null)).toBe(false)
    expect(isAdmin(undefined)).toBe(false)
    expect(isAdmin({})).toBe(false)
  })

  it('only trusts our own roles claim', () => {
    expect(isAdmin({ sub: 'auth0|123', roles: ['admin'] })).toBe(false)
  })
})
