import { render, screen, within } from '@testing-library/react'
import { AdminUserTable } from '@/components/admin/admin-user-table'
import type { AdminUser } from '@/lib/admin-user-queries'

// The link helper imports the Prisma client, which this component never calls
jest.mock('@/lib/prisma', () => ({ prisma: {} }))

const buyer: AdminUser = {
  id: '507f1f77bcf86cd799439011',
  auth0Id: 'auth0|ada',
  email: 'ada@example.com',
  name: 'Ada',
  createdAt: new Date('2026-12-01T12:00:00Z'),
  orderCount: 3,
  totalSpent: [
    { currency: 'EUR', amount: 4748 },
    { currency: 'GBP', amount: 1000 },
  ],
  lastOrderAt: new Date('2026-12-05T12:00:00Z'),
}

const newUser: AdminUser = {
  ...buyer,
  id: '507f1f77bcf86cd799439012',
  auth0Id: 'auth0|grace',
  email: 'grace@example.com',
  name: null,
  orderCount: 0,
  totalSpent: [],
  lastOrderAt: null,
}

// The table and the cards are both in the DOM; CSS (not loaded in jsdom) hides one of them
const tableRow = (email: string) =>
  within(within(screen.getByRole('table')).getByRole('row', { name: new RegExp(email) }))
const card = (email: string) =>
  within(within(screen.getByRole('list')).getByText(email).closest('li') as HTMLElement)

describe.each([
  ['table row', tableRow],
  ['card', card],
])('AdminUserTable: %s', (_label, find) => {
  it('shows the name, dates, orders and the spending per currency', () => {
    render(<AdminUserTable users={[buyer, newUser]} />)

    const user = find('ada@example.com')
    expect(user.getByText('Ada')).toBeInTheDocument()
    expect(user.getByText('1 December 2026')).toBeInTheDocument()
    expect(user.getByText('5 December 2026')).toBeInTheDocument()
    expect(user.getByText('3')).toBeInTheDocument()
    expect(user.getByText('€47.48 + £10.00')).toBeInTheDocument()
  })

  it('links to the orders only when there are orders', () => {
    render(<AdminUserTable users={[buyer, newUser]} />)

    expect(find('ada@example.com').getByRole('link', { name: 'View orders of ada@example.com' })).toHaveAttribute(
      'href',
      '/admin/orders?customer=auth0%7Cada',
    )
    expect(find('grace@example.com').queryByRole('link')).not.toBeInTheDocument()
  })
})

describe('AdminUserTable', () => {
  it('shows a message when no user matches', () => {
    render(<AdminUserTable users={[]} />)

    expect(screen.getByText('No users match this search.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
