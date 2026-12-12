import { render, screen, within } from '@testing-library/react'
import { AdminOrderTable } from '@/components/admin/admin-order-table'
import type { AdminOrder } from '@/lib/admin-order-queries'

const paidOrder: AdminOrder = {
  id: '507f1f77bcf86cd73f9a12c0',
  createdAt: new Date('2026-12-05T12:00:00Z'),
  status: 'PAID',
  amountTotal: 4998,
  currency: 'EUR',
  customerEmail: 'ada@example.com',
  needsReview: false,
  items: [{ quantity: 2 }, { quantity: 1 }],
}

const reviewOrder: AdminOrder = {
  ...paidOrder,
  id: '507f1f77bcf86cd73f9a12c1',
  status: 'REFUNDED',
  customerEmail: 'grace@example.com',
  needsReview: true,
}

// The table and the cards are both in the DOM; CSS (not loaded in jsdom) hides one of them
const tableRow = (name: RegExp) => within(within(screen.getByRole('table')).getByRole('row', { name }))
const card = (name: RegExp) => within(within(screen.getByRole('list')).getByRole('link', { name }))

describe('AdminOrderTable', () => {
  it.each([
    ['table row', tableRow],
    ['card', card],
  ])('shows the email, date, total and status in the %s', (_label, find) => {
    render(<AdminOrderTable orders={[paidOrder, reviewOrder]} />)

    const order = find(/#3F9A12C0/)
    expect(order.getByText('ada@example.com')).toBeInTheDocument()
    expect(order.getByText('5 December 2026')).toBeInTheDocument()
    expect(order.getByText('€49.98')).toBeInTheDocument()
    expect(order.getByText('Paid')).toBeInTheDocument()
  })

  it.each([
    ['table row', tableRow],
    ['card', card],
  ])('shows the Review badge only for orders that need it: %s', (_label, find) => {
    render(<AdminOrderTable orders={[paidOrder, reviewOrder]} />)

    expect(find(/#3F9A12C1/).getByText('Review')).toBeInTheDocument()
    expect(find(/#3F9A12C0/).queryByText('Review')).not.toBeInTheDocument()
  })

  it('links each order to its admin page', () => {
    render(<AdminOrderTable orders={[paidOrder]} />)

    const links = screen.getAllByRole('link', { name: /#3F9A12C0/ })
    expect(links).toHaveLength(2) // table and card
    links.forEach((link) => expect(link).toHaveAttribute('href', '/admin/orders/507f1f77bcf86cd73f9a12c0'))
  })

  it('shows a message when no order matches', () => {
    render(<AdminOrderTable orders={[]} />)

    expect(screen.getByText('No orders match this filter.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
