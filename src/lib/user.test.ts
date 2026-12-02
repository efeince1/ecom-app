/**
 * @jest-environment node
 */
import { getCurrentUser } from '@/lib/user'
import { auth0 } from '@/lib/auth0'
import { prisma } from '@/lib/prisma'
import { fakeSession } from '../../test/fake-session'

jest.mock('@/lib/auth0', () => ({
  auth0: { getSession: jest.fn() },
}))
// No database in unit tests: only the call to Prisma is checked
jest.mock('@/lib/prisma', () => ({
  prisma: { user: { upsert: jest.fn() } },
}))

const getSession = jest.mocked(auth0.getSession)
const upsertUser = jest.mocked(prisma.user.upsert)

describe('getCurrentUser', () => {
  it('returns null and does not touch the database when nobody is logged in', async () => {
    getSession.mockResolvedValue(null)

    await expect(getCurrentUser()).resolves.toBeNull()
    expect(upsertUser).not.toHaveBeenCalled()
  })

  it('saves an admin with role "admin"; later visits only update the role', async () => {
    getSession.mockResolvedValue(fakeSession(['admin']))

    await getCurrentUser()

    expect(upsertUser).toHaveBeenCalledWith({
      where: { auth0Id: 'auth0|123' },
      create: { auth0Id: 'auth0|123', email: 'user@example.com', name: 'Test User', role: 'admin' },
      // The profile form owns name and email: Auth0 must not overwrite them
      update: { role: 'admin' },
    })
  })

  it('saves everyone else as "customer" (also demotes a former admin on update)', async () => {
    getSession.mockResolvedValue(fakeSession(['customer']))

    await getCurrentUser()

    expect(upsertUser).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ role: 'customer' }),
        update: expect.objectContaining({ role: 'customer' }),
      }),
    )
  })

  it('stores an empty email when Auth0 has none', async () => {
    getSession.mockResolvedValue(fakeSession([], { email: undefined }))

    await getCurrentUser()

    expect(upsertUser).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ email: '' }),
      }),
    )
  })

  it('returns the user saved in the database', async () => {
    getSession.mockResolvedValue(fakeSession(['customer']))
    const dbUser = { id: '507f1f77bcf86cd799439011', auth0Id: 'auth0|123', role: 'customer' }
    upsertUser.mockResolvedValue(dbUser as never)

    await expect(getCurrentUser()).resolves.toBe(dbUser)
  })
})
