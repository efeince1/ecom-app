/**
 * @jest-environment node
 */
import { adminOrdersHref, getAdminOrder, getAdminOrders, parseAdminOrderFilters } from '@/lib/admin-order-queries'
import { prisma } from '@/lib/prisma'

// No database in unit tests: only the calls to Prisma are checked
jest.mock('@/lib/prisma', () => ({
  prisma: {
    order: { findMany: jest.fn(), findUnique: jest.fn(), count: jest.fn() },
    $transaction: jest.fn((queries: Promise<unknown>[]) => Promise.all(queries)),
  },
}))

const findOrders = jest.mocked(prisma.order.findMany)
const findOrder = jest.mocked(prisma.order.findUnique)
const countOrders = jest.mocked(prisma.order.count)

const ALL = { status: null, needsReview: false, customer: null, page: 1 }

beforeEach(() => {
  findOrders.mockResolvedValue([])
  countOrders.mockResolvedValue(0)
})

describe('parseAdminOrderFilters', () => {
  it('shows all orders from page 1 without any parameters', () => {
    expect(parseAdminOrderFilters({})).toEqual(ALL)
  })

  it('accepts a valid status', () => {
    expect(parseAdminOrderFilters({ status: 'PAID' })).toEqual({ ...ALL, status: 'PAID' })
  })

  it.each(['HACKED', 'paid', '', ['PAID', 'SHIPPED']])('ignores the invalid status %j', (status) => {
    expect(parseAdminOrderFilters({ status }).status).toBeNull()
  })

  it.each([
    ['1', true],
    ['0', false],
    ['true', false],
    [undefined, false],
  ])('review=%s → needsReview %s', (review, expected) => {
    expect(parseAdminOrderFilters({ review }).needsReview).toBe(expected)
  })

  it('accepts a customer of at most 128 characters', () => {
    expect(parseAdminOrderFilters({ customer: 'auth0|123' })).toEqual({ ...ALL, customer: 'auth0|123' })
    expect(parseAdminOrderFilters({ customer: 'a'.repeat(128) }).customer).toBe('a'.repeat(128))
  })

  it.each(['', 'a'.repeat(129), ['auth0|123', 'auth0|456'], undefined])('ignores the customer %j', (customer) => {
    expect(parseAdminOrderFilters({ customer }).customer).toBeNull()
  })

  it('accepts a positive page', () => {
    expect(parseAdminOrderFilters({ page: '2' }).page).toBe(2)
  })

  it.each(['-5', 'abc', '1.5', '0', '', '1e3', '99999999999999999999', ['2', '3']])(
    'falls back to page 1 for %j',
    (page) => {
      expect(parseAdminOrderFilters({ page }).page).toBe(1)
    },
  )
})

describe('adminOrdersHref', () => {
  it.each([
    [ALL, '/admin/orders'],
    [{ ...ALL, status: 'PAID' as const }, '/admin/orders?status=PAID'],
    [{ ...ALL, needsReview: true }, '/admin/orders?review=1'],
    [{ ...ALL, status: 'PAID' as const, page: 2 }, '/admin/orders?status=PAID&page=2'],
    [{ ...ALL, customer: 'auth0|123', page: 2 }, '/admin/orders?customer=auth0%7C123&page=2'],
  ])('%j → %s', (filters, href) => {
    expect(adminOrdersHref(filters)).toBe(href)
  })
})

describe('getAdminOrders', () => {
  it.each([
    ['no filter', ALL, {}],
    ['a status', { ...ALL, status: 'PAID' as const }, { status: 'PAID' }],
    ['needsReview', { ...ALL, needsReview: true }, { needsReview: true }],
    ['a customer', { ...ALL, customer: 'auth0|123' }, { auth0UserId: 'auth0|123' }],
    [
      'a customer and a status',
      { ...ALL, status: 'PAID' as const, customer: 'auth0|123' },
      { status: 'PAID', auth0UserId: 'auth0|123' },
    ],
  ])('uses the same where for the list and the total: %s', async (_label, filters, where) => {
    await getAdminOrders(filters)

    expect(findOrders).toHaveBeenCalledWith(
      expect.objectContaining({ where, orderBy: { createdAt: 'desc' }, skip: 0, take: 20 }),
    )
    expect(countOrders).toHaveBeenCalledWith({ where })
  })

  it('skips the first 20 orders on page 2', async () => {
    await getAdminOrders({ ...ALL, page: 2 })

    expect(findOrders).toHaveBeenCalledWith(expect.objectContaining({ skip: 20, take: 20 }))
  })

  it.each([
    [0, 1],
    [20, 1],
    [21, 2],
    [41, 3],
  ])('%i orders → %i page(s)', async (total, pageCount) => {
    countOrders.mockResolvedValue(total)

    await expect(getAdminOrders(ALL)).resolves.toEqual({ orders: [], total, page: 1, pageCount })
  })
})

describe('getAdminOrder', () => {
  it.each(['abc', '', '507f1f77bcf86cd73f9a12c00'])(
    'returns null for the malformed id "%s" without asking the database',
    async (id) => {
      await expect(getAdminOrder(id)).resolves.toBeNull()
      expect(findOrder).not.toHaveBeenCalled()
    },
  )

  it('loads the order by id', async () => {
    const order = { id: '507f1f77bcf86cd73f9a12c0' }
    findOrder.mockResolvedValue(order as never)

    await expect(getAdminOrder(order.id)).resolves.toBe(order)
    expect(findOrder).toHaveBeenCalledWith(expect.objectContaining({ where: { id: order.id } }))
  })
})
