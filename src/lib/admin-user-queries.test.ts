/**
 * @jest-environment node
 */
import { adminUsersHref, getAdminUsers, getCustomerEmail, parseAdminUserFilters } from '@/lib/admin-user-queries'
import { prisma } from '@/lib/prisma'

// No database in unit tests: only the calls to Prisma are checked
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findMany: jest.fn(), findUnique: jest.fn(), count: jest.fn() },
    order: { groupBy: jest.fn() },
    $transaction: jest.fn((queries: Promise<unknown>[]) => Promise.all(queries)),
  },
}))

const findUsers = jest.mocked(prisma.user.findMany)
const findUser = jest.mocked(prisma.user.findUnique)
const countUsers = jest.mocked(prisma.user.count)
const groupOrders = jest.mocked(prisma.order.groupBy) as unknown as jest.Mock

const ALL = { q: null, page: 1 }

const ada = {
  id: '507f1f77bcf86cd799439011',
  auth0Id: 'auth0|ada',
  email: 'ada@example.com',
  name: 'Ada',
  createdAt: new Date('2026-12-01T12:00:00Z'),
}
const grace = { ...ada, id: '507f1f77bcf86cd799439012', auth0Id: 'auth0|grace', email: 'grace@example.com' }

type GroupByArgs = { by: string[]; where: Record<string, unknown>; _sum?: unknown }

/** The two groupBy calls: all orders (count) and paid orders (sum) */
const countCall = () => groupOrders.mock.calls.map(([args]) => args as GroupByArgs).find((args) => !args._sum)
const revenueCall = () => groupOrders.mock.calls.map(([args]) => args as GroupByArgs).find((args) => args._sum)

function mockGroups(counts: unknown[], revenue: unknown[]) {
  groupOrders.mockImplementation(async (args: GroupByArgs) => (args._sum ? revenue : counts))
}

beforeEach(() => {
  findUsers.mockResolvedValue([ada, grace] as never)
  countUsers.mockResolvedValue(2)
  mockGroups([], [])
})

describe('parseAdminUserFilters', () => {
  it('shows all users from page 1 without any parameters', () => {
    expect(parseAdminUserFilters({})).toEqual(ALL)
  })

  it('trims q', () => {
    expect(parseAdminUserFilters({ q: '  ada@  ' }).q).toBe('ada@')
  })

  it.each(['', '   ', ['ada', 'grace']])('ignores q=%j', (q) => {
    expect(parseAdminUserFilters({ q }).q).toBeNull()
  })

  it('cuts q after 100 characters', () => {
    expect(parseAdminUserFilters({ q: 'a'.repeat(101) }).q).toBe('a'.repeat(100))
  })

  it.each([
    ['2', 2],
    ['-5', 1],
    ['abc', 1],
    ['0', 1],
    ['99999999999999999999', 1],
  ])('page=%s → %i', (page, expected) => {
    expect(parseAdminUserFilters({ page }).page).toBe(expected)
  })
})

describe('adminUsersHref', () => {
  it.each([
    [ALL, '/admin/users'],
    [{ q: 'a+b@x', page: 2 }, '/admin/users?q=a%2Bb%40x&page=2'],
  ])('%j → %s', (filters, href) => {
    expect(adminUsersHref(filters)).toBe(href)
  })
})

describe('getAdminUsers', () => {
  it('uses the same case-insensitive search for the list and the total', async () => {
    await getAdminUsers({ q: 'ADA', page: 2 })

    const where = { email: { contains: 'ADA', mode: 'insensitive' } }
    expect(findUsers).toHaveBeenCalledWith(
      expect.objectContaining({ where, orderBy: { createdAt: 'desc' }, skip: 20, take: 20 }),
    )
    expect(countUsers).toHaveBeenCalledWith({ where })
  })

  it('searches for special characters literally', async () => {
    await getAdminUsers({ q: 'a.b+(c', page: 1 })

    expect(countUsers).toHaveBeenCalledWith({
      where: { email: { contains: 'a\\.b\\+\\(c', mode: 'insensitive' } },
    })
  })

  it('selects only the fields of the list: no address', async () => {
    await getAdminUsers(ALL)

    expect(findUsers.mock.calls[0][0]?.select).toEqual({
      id: true,
      auth0Id: true,
      email: true,
      name: true,
      createdAt: true,
    })
  })

  it('reads only the orders of the users on this page', async () => {
    await getAdminUsers(ALL)

    expect(groupOrders).toHaveBeenCalledTimes(2)
    const auth0UserId = { in: ['auth0|ada', 'auth0|grace'] }
    expect(countCall()?.where).toEqual({ auth0UserId })
    expect(revenueCall()?.where).toEqual(expect.objectContaining({ auth0UserId }))
  })

  it('counts only PAID, SHIPPED and DELIVERED orders as spending, per currency', async () => {
    await getAdminUsers(ALL)

    expect(revenueCall()?.by).toEqual(['auth0UserId', 'currency'])
    expect(revenueCall()?.where.status).toEqual({ in: ['PAID', 'SHIPPED', 'DELIVERED'] })
  })

  it('adds the statistics to the right user', async () => {
    const older = new Date('2026-12-02T12:00:00Z')
    const newer = new Date('2026-12-05T12:00:00Z')
    mockGroups(
      [{ auth0UserId: 'auth0|grace', _count: 4 }],
      [
        { auth0UserId: 'auth0|grace', currency: 'EUR', _sum: { amountTotal: 4748 }, _max: { createdAt: newer } },
        { auth0UserId: 'auth0|grace', currency: 'GBP', _sum: { amountTotal: 1000 }, _max: { createdAt: older } },
      ],
    )

    await expect(getAdminUsers(ALL)).resolves.toEqual({
      users: [
        { ...ada, orderCount: 0, totalSpent: [], lastOrderAt: null },
        {
          ...grace,
          orderCount: 4,
          totalSpent: [
            { currency: 'EUR', amount: 4748 },
            { currency: 'GBP', amount: 1000 },
          ],
          lastOrderAt: newer,
        },
      ],
      total: 2,
      page: 1,
      pageCount: 1,
    })
  })

  it.each([
    [0, 1],
    [20, 1],
    [21, 2],
  ])('%i users → %i page(s)', async (total, pageCount) => {
    countUsers.mockResolvedValue(total)

    await expect(getAdminUsers(ALL)).resolves.toEqual(expect.objectContaining({ total, pageCount }))
  })
})

describe('getCustomerEmail', () => {
  it('reads only the email', async () => {
    findUser.mockResolvedValue({ email: 'ada@example.com' } as never)

    await expect(getCustomerEmail('auth0|ada')).resolves.toBe('ada@example.com')
    expect(findUser).toHaveBeenCalledWith({ where: { auth0Id: 'auth0|ada' }, select: { email: true } })
  })

  it('returns null for an unknown id', async () => {
    findUser.mockResolvedValue(null)

    await expect(getCustomerEmail('auth0|nobody')).resolves.toBeNull()
  })
})
