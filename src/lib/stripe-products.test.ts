/**
 * @jest-environment node
 */
import { getStripe } from '@/lib/stripe'
import { createStripeProduct, type StripeProductInput } from '@/lib/stripe-products'

jest.mock('@/lib/stripe', () => {
  // getStripe() returns the same fake client every time, like the real lazy client
  const stripe = { products: { create: jest.fn() } }
  return { getStripe: () => stripe }
})

const createProduct = jest.mocked(getStripe().products.create)

const lamp: StripeProductInput = {
  name: 'Ljus Table Lamp',
  description: 'Oak tripod lamp with a linen shade.',
  imageUrls: ['https://example.public.blob.vercel-storage.com/products/lamp-abc.jpg'],
  isActive: true,
  priceCents: 8900,
  currency: 'EUR',
}

const expectedParams = {
  name: 'Ljus Table Lamp',
  description: 'Oak tripod lamp with a linen shade.',
  images: lamp.imageUrls,
  active: true,
  default_price_data: { currency: 'eur', unit_amount: 8900 },
}

beforeEach(() => {
  createProduct.mockResolvedValue({ id: 'prod_123', default_price: 'price_123' } as never)
})

describe('createStripeProduct', () => {
  it('creates the product with a default price and returns both ids', async () => {
    await expect(createStripeProduct(lamp)).resolves.toEqual({
      stripeProductId: 'prod_123',
      stripePriceId: 'price_123',
    })
  })

  it('sends no request options without an idempotency key (the admin form)', async () => {
    await createStripeProduct(lamp)

    expect(createProduct).toHaveBeenCalledTimes(1)
    expect(createProduct.mock.calls[0]).toEqual([expectedParams])
  })

  it('passes the idempotency key to Stripe', async () => {
    await createStripeProduct(lamp, { idempotencyKey: 'seed-product-ljus-table-lamp' })

    expect(createProduct).toHaveBeenCalledWith(expectedParams, { idempotencyKey: 'seed-product-ljus-table-lamp' })
  })

  it('treats an empty key like no key', async () => {
    await createStripeProduct(lamp, { idempotencyKey: '' })

    expect(createProduct.mock.calls[0]).toEqual([expectedParams])
  })

  it('reads the price id when Stripe returns the expanded price object', async () => {
    createProduct.mockResolvedValue({ id: 'prod_123', default_price: { id: 'price_456' } } as never)

    await expect(createStripeProduct(lamp)).resolves.toEqual({
      stripeProductId: 'prod_123',
      stripePriceId: 'price_456',
    })
  })

  it('throws when Stripe returns no default price', async () => {
    createProduct.mockResolvedValue({ id: 'prod_123', default_price: null } as never)

    await expect(createStripeProduct(lamp)).rejects.toThrow('Stripe did not return a default price')
  })
})
