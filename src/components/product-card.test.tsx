import { render, screen } from '@testing-library/react'
import { ProductCard } from '@/components/product-card'

// A plain <img> instead of next/image: we test our card, not Next's image optimizer.
// React is required inside the factory because jest.mock is hoisted above the imports.
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt }: { src: string; alt: string }) => {
    const React = jest.requireActual<typeof import('react')>('react')
    return React.createElement('img', { src, alt })
  },
}))

const product = {
  id: '507f1f77bcf86cd799439011',
  name: 'Desk Lamp',
  priceCents: 1999,
  currency: 'EUR' as const,
  category: 'HOME' as const,
  stock: 5,
  imageUrls: ['https://example.com/lamp-1.jpg', 'https://example.com/lamp-2.jpg'],
}

describe('ProductCard', () => {
  it('shows the name, category and formatted price', () => {
    render(<ProductCard product={product} />)

    expect(screen.getByRole('heading', { name: 'Desk Lamp' })).toBeInTheDocument()
    expect(screen.getByText('Home')).toBeInTheDocument()
    expect(screen.getByText('€19.99')).toBeInTheDocument()
  })

  it('links the whole card to the product page', () => {
    render(<ProductCard product={product} />)

    expect(screen.getByRole('link', { name: /desk lamp/i })).toHaveAttribute(
      'href',
      '/products/507f1f77bcf86cd799439011',
    )
  })

  it('shows the first image', () => {
    const { container } = render(<ProductCard product={product} />)

    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.com/lamp-1.jpg')
  })

  it('shows a placeholder instead of an image when there are no images', () => {
    const { container } = render(<ProductCard product={{ ...product, imageUrls: [] }} />)

    expect(container.querySelector('img')).toBeNull()
  })

  it('shows "Out of stock" only when the stock is 0', () => {
    const { rerender } = render(<ProductCard product={{ ...product, stock: 0 }} />)
    expect(screen.getByText('Out of stock')).toBeInTheDocument()

    rerender(<ProductCard product={{ ...product, stock: 1 }} />)
    expect(screen.queryByText('Out of stock')).not.toBeInTheDocument()
  })

  it('matches the saved snapshot', () => {
    const { container } = render(<ProductCard product={product} />)

    expect(container.firstChild).toMatchSnapshot()
  })
})
