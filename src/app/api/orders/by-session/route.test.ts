/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { GET } from './route'
import { auth0 } from '@/lib/auth0'
import { prisma } from '@/lib/prisma'
import { fakeSession } from '../../../../../test/fake-session'

jest.mock('@/lib/auth0', () => ({
  auth0: { getSession: jest.fn() },
}))
jest.mock('@/lib/prisma', () => ({
  prisma: { order: { findFirst: jest.fn() } },
}))

const getSession = jest.mocked(auth0.getSession)
const findOrder = jest.mocked(prisma.order.findFirst)

const bySession = (query: string) =>
  GET(new NextRequest(`http://localhost:3000/api/orders/by-session${query}`))

beforeEach(() => {
  getSession.mockResolvedValue(fakeSession(['customer'], { sub: 'auth0|buyer' }))
  findOrder.mockResolvedValue(null)
})

describe('GET /api/orders/by-session', () => {
  it('answers 401 and does not touch the database when nobody is logged in', async () => {
    getSession.mockResolvedValue(null)

    const response = await bySession('?session_id=cs_test_123')

    expect(response.status).toBe(401)
    expect(findOrder).not.toHaveBeenCalled()
  })

  it('looks for an order of the logged-in user, whatever the request says', async () => {
    const order = { id: '507f1f77bcf86cd73f9a12c0', status: 'PAID' }
    findOrder.mockResolvedValue(order as never)

    const response = await bySession('?session_id=cs_test_123&auth0UserId=auth0|victim')

    expect(findOrder).toHaveBeenCalledWith(
      expect.objectContaining({ where: { stripeSessionId: 'cs_test_123', auth0UserId: 'auth0|buyer' } }),
    )
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ order })
  })

  it('answers with order null while the order does not exist yet', async () => {
    const response = await bySession('?session_id=cs_test_123')

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ order: null })
  })

  it.each(['', '?session_id=', '?session_id=pi_123'])(
    'answers with order null for "%s" without asking the database',
    async (query) => {
      const response = await bySession(query)

      expect(response.status).toBe(200)
      await expect(response.json()).resolves.toEqual({ order: null })
      expect(findOrder).not.toHaveBeenCalled()
    },
  )

  it('is never cached', async () => {
    const response = await bySession('?session_id=cs_test_123')

    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })
})
