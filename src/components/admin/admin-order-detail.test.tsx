import { render, screen } from '@testing-library/react'
import { AdminOrderDetail } from '@/components/admin/admin-order-detail'
import type { AdminOrderDetail as Order } from '@/lib/admin-order-queries'

jest.mock('@/app/admin/orders/actions', () => ({ updateOrderStatus: jest.fn() }))

const REVIEW = 'This order needs a review: check stock, refunds and disputes in Stripe.'

const order: Order = {
  id: '507f1f77bcf86cd73f9a12c0',
  createdAt: new Date('2026-12-05T12:00:00Z'),
  updatedAt: new Date('2026-12-06T12:00:00Z'),
  status: 'PAID',
  amountTotal: 1800, // a discount was applied in Stripe
  currency: 'EUR',
  customerEmail: 'ada@example.com',
  needsReview: false,
  stripePaymentIntentId: 'pi_123',
  shippingName: 'Ada Buyer',
  shippingAddress: { line1: 'Main Street 1', line2: null, city: 'Berlin', postalCode: '10115', country: 'DE' },
  items: [
    { productId: '507f1f77bcf86cd799439011', name: 'Desk Lamp', imageUrl: null, priceCents: 1999, quantity: 1 },
  ],
}

describe('AdminOrderDetail', () => {
  it('shows the customer, the charged total and the address', () => {
    render(<AdminOrderDetail order={order} />)

    expect(screen.getByRole('link', { name: 'ada@example.com' })).toHaveAttribute('href', 'mailto:ada@example.com')
    expect(screen.getByText('€18.00')).toBeInTheDocument()
    expect(screen.getByText('Main Street 1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to orders' })).toHaveAttribute('href', '/admin/orders')
  })

  it('opens the payment in Stripe in a new tab', () => {
    render(<AdminOrderDetail order={order} />)

    const link = screen.getByRole('link', { name: /open in stripe/i })
    expect(link).toHaveAttribute('href', 'https://dashboard.stripe.com/test/payments/pi_123')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('hides the Stripe link when there is no payment id', () => {
    render(<AdminOrderDetail order={{ ...order, stripePaymentIntentId: null }} />)

    expect(screen.queryByRole('link', { name: /open in stripe/i })).not.toBeInTheDocument()
  })

  it('shows the review warning only when the order needs it', () => {
    const { rerender } = render(<AdminOrderDetail order={order} />)
    expect(screen.queryByText(REVIEW)).not.toBeInTheDocument()

    rerender(<AdminOrderDetail order={{ ...order, needsReview: true }} />)
    expect(screen.getByText(REVIEW)).toBeInTheDocument()
  })
})
