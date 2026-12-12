import { render, screen, within } from '@testing-library/react'
import { OrderDetail } from '@/components/orders/order-detail'
import type { CustomerOrderDetail } from '@/lib/order-queries'

// order-queries imports the Prisma client, which this component never calls
jest.mock('@/lib/prisma', () => ({ prisma: {} }))
// A plain <img> instead of next/image (see product-card.test.tsx)
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt }: { src: string; alt: string }) => {
    const React = jest.requireActual<typeof import('react')>('react')
    return React.createElement('img', { src, alt })
  },
}))

const order: CustomerOrderDetail = {
  id: '507f1f77bcf86cd73f9a12c0',
  createdAt: new Date('2026-12-05T12:00:00Z'),
  status: 'SHIPPED',
  amountTotal: 4500, // the items add up to 5000: a discount was applied in Stripe
  currency: 'EUR',
  shippingName: 'Ada Buyer',
  shippingAddress: {
    line1: 'Main Street 1',
    line2: 'Floor 2',
    city: 'Berlin',
    postalCode: '10115',
    country: 'DE',
  },
  items: [
    {
      productId: '507f1f77bcf86cd799439011',
      name: 'Desk Lamp',
      imageUrl: 'https://example.com/lamp.jpg',
      priceCents: 1999,
      quantity: 2,
    },
    { productId: '507f1f77bcf86cd799439012', name: 'Mug', imageUrl: null, priceCents: 1002, quantity: 1 },
  ],
}

const items = () => within(screen.getByRole('region', { name: 'Items' }))

describe('OrderDetail', () => {
  it('shows the order number, date, status and its description', () => {
    render(<OrderDetail order={order} />)

    expect(screen.getByRole('heading', { level: 1, name: 'Order #3F9A12C0' })).toBeInTheDocument()
    expect(screen.getByText('5 December 2026')).toBeInTheDocument()
    expect(screen.getByText('Shipped', { selector: '[data-slot="badge"]' })).toBeInTheDocument()
    expect(screen.getByText('Your order is on its way.')).toBeInTheDocument()
  })

  it('shows each item with its quantity, unit price and line total', () => {
    render(<OrderDetail order={order} />)

    const [lamp, mug] = items().getAllByRole('listitem')
    expect(within(lamp).getByText('Desk Lamp')).toBeInTheDocument()
    expect(within(lamp).getByText('2 × €19.99')).toBeInTheDocument()
    expect(within(lamp).getByText('€39.98')).toBeInTheDocument()
    expect(lamp.querySelector('img')).toHaveAttribute('src', 'https://example.com/lamp.jpg')

    expect(within(mug).getByText('1 × €10.02')).toBeInTheDocument()
    expect(within(mug).getByText('€10.02')).toBeInTheDocument()
    expect(mug.querySelector('img')).toBeNull() // placeholder icon
  })

  it('shows the total from amountTotal, not the sum of the items', () => {
    render(<OrderDetail order={order} />)

    expect(items().getByText('€45.00')).toBeInTheDocument()
    expect(screen.queryByText('€50.00')).not.toBeInTheDocument()
  })

  it('shows the shipping name and address', () => {
    render(<OrderDetail order={order} />)

    const shipping = within(screen.getByRole('region', { name: 'Shipping address' }))
    for (const line of ['Ada Buyer', 'Main Street 1', 'Floor 2', '10115 Berlin', 'DE']) {
      expect(shipping.getByText(line)).toBeInTheDocument()
    }
  })

  it('hides the shipping section when there is no address', () => {
    render(<OrderDetail order={{ ...order, shippingAddress: null }} />)

    expect(screen.queryByRole('region', { name: 'Shipping address' })).not.toBeInTheDocument()
  })

  it.each([
    ['PAID', 'Paid'],
    ['SHIPPED', 'Shipped'],
    ['DELIVERED', 'Delivered'],
  ] as const)('marks only the current step for %s', (status, label) => {
    render(<OrderDetail order={{ ...order, status }} />)

    const steps = within(screen.getByRole('list', { name: 'Order progress' })).getAllByRole('listitem')
    expect(steps.map((step) => step.textContent)).toEqual(['Paid', 'Shipped', 'Delivered'])
    const current = steps.filter((step) => step.getAttribute('aria-current') === 'step')
    expect(current.map((step) => step.textContent)).toEqual([label])
  })

  it.each([
    ['PENDING', 'We are waiting for your payment to be confirmed.'],
    ['CANCELLED', 'The payment failed, so the order was cancelled.'],
    ['REFUNDED', 'This order was refunded.'],
  ] as const)('shows only the description, no progress, for %s', (status, description) => {
    render(<OrderDetail order={{ ...order, status }} />)

    expect(screen.getByText(description)).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Order progress' })).not.toBeInTheDocument()
  })

  it('links back to the order list and not to the products', () => {
    render(<OrderDetail order={order} />)

    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAccessibleName('Back to my orders')
    expect(links[0]).toHaveAttribute('href', '/orders')
  })
})
