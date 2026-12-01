import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddToCartButton } from '@/components/cart/add-to-cart-button'
import { STORAGE_KEY } from '@/hooks/use-cart'

const storedCart = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
const saveCart = (items: unknown[]) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))

const LAMP_ID = '507f1f77bcf86cd799439011'

beforeEach(() => {
  window.localStorage.clear()
})

describe('AddToCartButton', () => {
  it('shows a message instead of the button when the product is out of stock', () => {
    render(<AddToCartButton productId={LAMP_ID} currency="EUR" stock={0} />)

    expect(screen.getByText('This product is currently out of stock.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add to cart' })).not.toBeInTheDocument()
  })

  it('adds one item by default and links to the cart', async () => {
    const user = userEvent.setup()
    render(<AddToCartButton productId={LAMP_ID} currency="EUR" stock={5} />)

    await user.click(screen.getByRole('button', { name: 'Add to cart' }))

    expect(screen.getByRole('status')).toHaveTextContent('Added 1 to your cart.')
    expect(screen.getByRole('link', { name: 'View cart' })).toHaveAttribute('href', '/cart')
    expect(storedCart()).toEqual([{ productId: LAMP_ID, quantity: 1, currency: 'EUR' }])
  })

  it('adds the quantity chosen with the "+" button', async () => {
    const user = userEvent.setup()
    render(<AddToCartButton productId={LAMP_ID} currency="EUR" stock={5} />)

    await user.click(screen.getByRole('button', { name: 'Increase quantity' }))
    await user.click(screen.getByRole('button', { name: 'Increase quantity' }))
    await user.click(screen.getByRole('button', { name: 'Add to cart' }))

    expect(screen.getByRole('status')).toHaveTextContent('Added 3 to your cart.')
    expect(storedCart()).toEqual([{ productId: LAMP_ID, quantity: 3, currency: 'EUR' }])
  })

  it('shows an error when the cart has products in another currency', async () => {
    saveCart([{ productId: '507f1f77bcf86cd799439012', quantity: 1, currency: 'GBP' }])
    const user = userEvent.setup()
    render(<AddToCartButton productId={LAMP_ID} currency="EUR" stock={5} />)

    await user.click(screen.getByRole('button', { name: 'Add to cart' }))

    expect(screen.getByRole('alert')).toHaveTextContent('GBP')
    expect(storedCart()).toHaveLength(1) // nothing was added
  })

  it('disables the button when the whole stock is already in the cart', () => {
    saveCart([{ productId: LAMP_ID, quantity: 2, currency: 'EUR' }])

    render(<AddToCartButton productId={LAMP_ID} currency="EUR" stock={2} />)

    expect(screen.getByText('All 2 available items are in your cart.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to cart' })).toBeDisabled()
  })
})
