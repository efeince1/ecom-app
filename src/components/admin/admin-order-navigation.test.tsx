import { render, screen } from '@testing-library/react'
import { AdminOrderFilters } from '@/components/admin/admin-order-filters'
import { AdminOrderPagination } from '@/components/admin/admin-order-pagination'

// admin-order-queries imports the Prisma client, which these components never call
jest.mock('@/lib/prisma', () => ({ prisma: {} }))

const ALL = { status: null, needsReview: false, customer: null, page: 1 }

describe('AdminOrderFilters', () => {
  it('links every filter to its own URL, without the page', () => {
    render(<AdminOrderFilters filters={{ ...ALL, status: 'PAID', page: 3 }} />)

    const links = screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])
    expect(links).toEqual([
      ['All', '/admin/orders'],
      ['Paid', '/admin/orders?status=PAID'],
      ['Shipped', '/admin/orders?status=SHIPPED'],
      ['Delivered', '/admin/orders?status=DELIVERED'],
      ['Pending', '/admin/orders?status=PENDING'],
      ['Cancelled', '/admin/orders?status=CANCELLED'],
      ['Refunded', '/admin/orders?status=REFUNDED'],
      ['Needs review', '/admin/orders?review=1'],
    ])
  })

  it('keeps the customer when the status changes', () => {
    render(<AdminOrderFilters filters={{ ...ALL, customer: 'auth0|123' }} />)

    expect(screen.getByRole('link', { name: 'All' })).toHaveAttribute('href', '/admin/orders?customer=auth0%7C123')
    expect(screen.getByRole('link', { name: 'Paid' })).toHaveAttribute(
      'href',
      '/admin/orders?status=PAID&customer=auth0%7C123',
    )
  })

  it.each([
    ['All', ALL],
    ['Paid', { ...ALL, status: 'PAID' as const }],
    ['Needs review', { ...ALL, needsReview: true }],
  ])('marks only "%s" as the current filter', (label, filters) => {
    render(<AdminOrderFilters filters={filters} />)

    const current = screen.getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page')
    expect(current.map((link) => link.textContent)).toEqual([label])
  })
})

describe('AdminOrderPagination', () => {
  it('shows nothing when there is one page', () => {
    const { container } = render(<AdminOrderPagination filters={ALL} pageCount={1} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('keeps the filter in Previous and Next', () => {
    render(<AdminOrderPagination filters={{ ...ALL, status: 'PAID', page: 2 }} pageCount={3} />)

    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Previous' })).toHaveAttribute('href', '/admin/orders?status=PAID')
    expect(screen.getByRole('link', { name: 'Next' })).toHaveAttribute('href', '/admin/orders?status=PAID&page=3')
  })

  it('keeps the customer in Next', () => {
    render(<AdminOrderPagination filters={{ ...ALL, customer: 'auth0|123' }} pageCount={2} />)

    expect(screen.getByRole('link', { name: 'Next' })).toHaveAttribute(
      'href',
      '/admin/orders?customer=auth0%7C123&page=2',
    )
  })

  it('has no Previous on the first page and no Next on the last page', () => {
    const { rerender } = render(<AdminOrderPagination filters={ALL} pageCount={2} />)
    expect(screen.queryByRole('link', { name: 'Previous' })).not.toBeInTheDocument()

    rerender(<AdminOrderPagination filters={{ ...ALL, page: 2 }} pageCount={2} />)
    expect(screen.queryByRole('link', { name: 'Next' })).not.toBeInTheDocument()
  })
})
