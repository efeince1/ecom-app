/**
 * @jest-environment node
 */
import { getAdminSession } from '@/lib/admin'
import { auth0 } from '@/lib/auth0'
import { fakeSession } from '../../test/fake-session'

// Replace the real Auth0 client: no env vars, no cookies, full control over the session
jest.mock('@/lib/auth0', () => ({
  auth0: { getSession: jest.fn() },
}))

const getSession = jest.mocked(auth0.getSession)

describe('getAdminSession', () => {
  it('returns null when nobody is logged in', async () => {
    getSession.mockResolvedValue(null)

    await expect(getAdminSession()).resolves.toBeNull()
  })

  it('returns null for a logged-in customer', async () => {
    getSession.mockResolvedValue(fakeSession(['customer']))

    await expect(getAdminSession()).resolves.toBeNull()
  })

  it('returns the session for an admin', async () => {
    const session = fakeSession(['admin'])
    getSession.mockResolvedValue(session)

    await expect(getAdminSession()).resolves.toBe(session)
  })

  it('returns the session for a superadmin', async () => {
    const session = fakeSession(['superadmin'])
    getSession.mockResolvedValue(session)

    await expect(getAdminSession()).resolves.toBe(session)
  })

  it('fails closed: an Auth0 error is not treated as "allowed"', async () => {
    getSession.mockRejectedValue(new Error('Auth0 is down'))

    await expect(getAdminSession()).rejects.toThrow('Auth0 is down')
  })
})
