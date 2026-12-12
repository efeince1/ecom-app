/**
 * @jest-environment node
 */
import { getCustomerOrders, shortOrderId } from '@/lib/order-queries'
import { prisma } from '@/lib/prisma'

// No database in unit tests: only the call to Prisma is checked
jest.mock('@/lib/prisma', () => ({
  prisma: { order: { findMany: jest.fn() } },
}))

const findOrders = jest.mocked(prisma.order.findMany)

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

describe('shortOrderId', () => {
  it('shows the last 8 characters in upper case', () => {
    expect(shortOrderId('507f1f77bcf86cd73f9a12c0')).toBe('#3F9A12C0')
  })
})
