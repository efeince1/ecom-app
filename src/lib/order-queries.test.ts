/**
 * @jest-environment node
 */
import { getCustomerOrder, getCustomerOrderBySession, getCustomerOrders } from '@/lib/order-queries'
import { prisma } from '@/lib/prisma'

// No database in unit tests: only the call to Prisma is checked
jest.mock('@/lib/prisma', () => ({
  prisma: { order: { findMany: jest.fn(), findFirst: jest.fn() } },
}))

const findOrders = jest.mocked(prisma.order.findMany)
const findOrder = jest.mocked(prisma.order.findFirst)

const ORDER_ID = '507f1f77bcf86cd73f9a12c0'

describe('getCustomerOrders', () => {
  it('only asks for the orders of the given user, newest first', async () => {
    await getCustomerOrders('auth0|buyer')

    expect(findOrders).toHaveBeenCalledTimes(1)
    const query = findOrders.mock.calls[0][0]
    expect(query?.where).toEqual({ auth0UserId: 'auth0|buyer' })
    expect(query?.orderBy).toEqual({ createdAt: 'desc' })
    expect(query?.take).toBe(50)
  })

  it.each(['shippingAddress', 'customerEmail', 'stripePaymentIntentId', 'needsReview'])(
    'does not select %s',
    async (field) => {
      await getCustomerOrders('auth0|buyer')

      const select = findOrders.mock.calls[0][0]?.select
      expect(select).toEqual(expect.objectContaining({ id: true })) // without a select, Prisma returns every field
      expect(select).not.toHaveProperty(field)
    },
  )

  it('returns the orders from the database', async () => {
    const orders = [{ id: '507f1f77bcf86cd73f9a12c0' }]
    findOrders.mockResolvedValue(orders as never)

    await expect(getCustomerOrders('auth0|buyer')).resolves.toBe(orders)
  })
})

describe('getCustomerOrder', () => {
  it.each(['abc', '', 'zzzzzzzzzzzzzzzzzzzzzzzz', `${ORDER_ID}0`, `${ORDER_ID}\n`])(
    'returns null for the malformed id %j without asking the database',
    async (id) => {
      await expect(getCustomerOrder('auth0|buyer', id)).resolves.toBeNull()
      expect(findOrder).not.toHaveBeenCalled()
    },
  )

  it('looks for the id and the owner in the same query', async () => {
    await getCustomerOrder('auth0|buyer', ORDER_ID)

    expect(findOrder).toHaveBeenCalledTimes(1)
    expect(findOrder.mock.calls[0][0]?.where).toEqual({ id: ORDER_ID, auth0UserId: 'auth0|buyer' })
  })

  it.each(['customerEmail', 'needsReview', 'stripeSessionId', 'stripePaymentIntentId'])(
    'does not select %s',
    async (field) => {
      await getCustomerOrder('auth0|buyer', ORDER_ID)

      const select = findOrder.mock.calls[0][0]?.select
      expect(select).toEqual(expect.objectContaining({ id: true })) // without a select, Prisma returns every field
      expect(select).not.toHaveProperty(field)
    },
  )

  it('returns null when there is no such order for this customer', async () => {
    findOrder.mockResolvedValue(null)

    await expect(getCustomerOrder('auth0|buyer', ORDER_ID)).resolves.toBeNull()
  })

  it('returns the order from the database', async () => {
    const order = { id: ORDER_ID }
    findOrder.mockResolvedValue(order as never)

    await expect(getCustomerOrder('auth0|buyer', ORDER_ID)).resolves.toBe(order)
  })
})

describe('getCustomerOrderBySession', () => {
  it('looks for the Checkout Session and the owner in the same query', async () => {
    await getCustomerOrderBySession('auth0|buyer', 'cs_test_123')

    expect(findOrder).toHaveBeenCalledTimes(1)
    expect(findOrder).toHaveBeenCalledWith({
      where: { stripeSessionId: 'cs_test_123', auth0UserId: 'auth0|buyer' },
      select: { id: true, status: true },
    })
  })

  it.each(['', 'pi_123', 'CS_test_123', ' cs_test_123'])(
    'returns null for %j without asking the database',
    async (sessionId) => {
      await expect(getCustomerOrderBySession('auth0|buyer', sessionId)).resolves.toBeNull()
      expect(findOrder).not.toHaveBeenCalled()
    },
  )
})
