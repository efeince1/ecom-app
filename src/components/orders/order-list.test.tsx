import { render, screen, within } from '@testing-library/react'
import { OrderList } from '@/components/orders/order-list'
import type { CustomerOrder } from '@/lib/order-queries'

// order-queries imports the Prisma client, which this component never calls
jest.mock('@/lib/prisma', () => ({ prisma: {} }))

const paidOrder: CustomerOrder = {
  id: '507f1f77bcf86cd73f9a12c0',
  createdAt: new Date('2026-12-05T12:00:00Z'),
  status: 'PAID',
  amountTotal: 4998,
  currency: 'EUR',
  items: [{ quantity: 2 }, { quantity: 1 }],
}

const refundedOrder: CustomerOrder = {
  id: '507f1f77bcf86cd73f9a12c1',
  createdAt: new Date('2026-12-01T12:00:00Z'),
  status: 'REFUNDED',
  amountTotal: 1000,
  currency: 'GBP',
  items: [{ quantity: 1 }],
}

describe('OrderList', () => {
  it('links each order to its own page', () => {
    render(<OrderList orders={[paidOrder, refundedOrder]} />)

    expect(screen.getAllByRole('link')).toHaveLength(2)
    expect(screen.getByRole('link', { name: /#3F9A12C0/ })).toHaveAttribute(
      'href',
      '/orders/507f1f77bcf86cd73f9a12c0',
    )
    expect(screen.getByRole('link', { name: /#3F9A12C1/ })).toHaveAttribute(
      'href',
      '/orders/507f1f77bcf86cd73f9a12c1',
    )
  })

  it('shows the date, status, item count and total of each order', () => {
    render(<OrderList orders={[paidOrder, refundedOrder]} />)

    const paid = within(screen.getByRole('link', { name: /#3F9A12C0/ }))
    expect(paid.getByText('5 December 2026')).toBeInTheDocument()
    expect(paid.getByText('Paid')).toBeInTheDocument()
    expect(paid.getByText('3 items')).toBeInTheDocument()
    expect(paid.getByText('€49.98')).toBeInTheDocument()

    const refunded = within(screen.getByRole('link', { name: /#3F9A12C1/ }))
    expect(refunded.getByText('Refunded')).toBeInTheDocument()
    expect(refunded.getByText('1 item')).toBeInTheDocument()
    expect(refunded.getByText('£10.00')).toBeInTheDocument()
  })

  it('shows a message and a link to the products when there are no orders', () => {
    render(<OrderList orders={[]} />)

    expect(screen.getByText('You have no orders yet.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse products' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
