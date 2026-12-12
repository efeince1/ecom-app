import { render, screen } from '@testing-library/react'
import AdminPage from '@/app/admin/page'
import { prisma } from '@/lib/prisma'

jest.mock('@/lib/auth0', () => ({
  auth0: { getSession: jest.fn().mockResolvedValue({ user: { email: 'admin@example.com' } }) },
}))
jest.mock('@/lib/prisma', () => ({
  prisma: {
    order: { count: jest.fn() },
    user: { count: jest.fn() },
    product: { count: jest.fn() },
    $transaction: jest.fn((queries: Promise<unknown>[]) => Promise.all(queries)),
  },
}))

const countOrders = jest.mocked(prisma.order.count) as unknown as jest.Mock

beforeEach(() => {
  countOrders.mockImplementation(async (args?: { where: { status?: string; needsReview?: boolean } }) => {
    if (args?.where.status === 'PAID') return 1
    if (args?.where.needsReview === true) return 2
    return 7
  })
  jest.mocked(prisma.user.count).mockResolvedValue(4)
  jest.mocked(prisma.product.count).mockResolvedValue(9)
})

describe('AdminPage', () => {
  it.each([
    ['To ship', '1 order', '/admin/orders?status=PAID'],
    ['Needs review', '2 orders', '/admin/orders?review=1'],
    ['Orders', '7 orders', '/admin/orders'],
    ['Users', '4 users', '/admin/users'],
    ['Products', '9 products', '/admin/products'],
  ])('%s shows "%s" and links to %s', async (title, count, href) => {
    render(await AdminPage())

    const card = screen.getByRole('heading', { name: title }).closest('a')
    expect(card).toHaveAttribute('href', href)
    expect(card).toHaveTextContent(count)
  })

  it('loads all counts in one transaction', async () => {
    render(await AdminPage())

    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(jest.mocked(prisma.$transaction).mock.calls[0][0]).toHaveLength(5)
  })
})
