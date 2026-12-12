/**
 * @jest-environment node
 */
import { onAuth0Callback } from '@/lib/on-auth0-callback'
import { prisma } from '@/lib/prisma'
import { fakeSession } from '../../test/fake-session'

// No database in unit tests: only the call to Prisma is checked
jest.mock('@/lib/prisma', () => ({
  prisma: { user: { upsert: jest.fn() } },
}))

const upsertUser = jest.mocked(prisma.user.upsert)

const ctx = { appBaseUrl: 'http://localhost:3000', returnTo: '/admin/users?q=ada' }

afterEach(() => {
  jest.restoreAllMocks() // undo the console.error spy
})

describe('onAuth0Callback', () => {
  it('saves the user from the claims and goes to returnTo', async () => {
    const response = await onAuth0Callback(null, ctx, fakeSession(['admin']))

    expect(upsertUser).toHaveBeenCalledTimes(1)
    expect(upsertUser).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { auth0Id: 'auth0|123' },
        create: { auth0Id: 'auth0|123', email: 'user@example.com', name: 'Test User', role: 'admin' },
      }),
    )
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/admin/users?q=ada')
  })

  it('updates only the role of an existing user', async () => {
    await onAuth0Callback(null, ctx, fakeSession(['customer']))

    expect(upsertUser.mock.calls[0][0].update).toEqual({ role: 'customer' })
  })

  it('goes to the home page without a returnTo', async () => {
    const response = await onAuth0Callback(null, { ...ctx, returnTo: undefined }, fakeSession())

    expect(response.headers.get('location')).toBe('http://localhost:3000/')
  })

  it('does not save anything when Auth0 returns an error', async () => {
    const error = Object.assign(new Error('Login failed'), { code: 'authorization_error' })

    const response = await onAuth0Callback(error as never, ctx, null)

    expect(upsertUser).not.toHaveBeenCalled()
    expect(response.status).toBe(500)
    await expect(response.text()).resolves.toBe('Login failed')
  })

  it('still completes the login when the database fails, and logs no personal data', async () => {
    const logError = jest.spyOn(console, 'error').mockImplementation(() => {})
    upsertUser.mockRejectedValueOnce(new Error('Cannot save user@example.com (auth0|123)'))

    const response = await onAuth0Callback(null, ctx, fakeSession(['customer']))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/admin/users?q=ada')
    expect(logError).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(logError.mock.calls)).not.toMatch(/user@example\.com|auth0\|123|Test User/)
  })
})
