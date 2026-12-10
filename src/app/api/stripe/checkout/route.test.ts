/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { POST } from './route'
import { auth0 } from '@/lib/auth0'
import { prisma } from '@/lib/prisma'
import { getStripe } from '@/lib/stripe'
import { SHIPPING_COUNTRIES } from '@/lib/shipping'
import { fakeSession } from '../../../../../test/fake-session'

// The three boundaries of this route: Auth0, the database and Stripe
jest.mock('@/lib/auth0', () => ({
  auth0: { getSession: jest.fn() },
}))
jest.mock('@/lib/prisma', () => ({
  prisma: { product: { findMany: jest.fn() } },
}))
jest.mock('@/lib/stripe', () => {
  // getStripe() returns the same fake client every time, like the real lazy client
  const stripe = { checkout: { sessions: { create: jest.fn() } } }
  return { getStripe: () => stripe }
})

const getSession = jest.mocked(auth0.getSession)
const findProducts = jest.mocked(prisma.product.findMany)
const createCheckoutSession = jest.mocked(getStripe().checkout.sessions.create)

const LAMP_ID = '507f1f77bcf86cd799439011'
const CHAIR_ID = '507f1f77bcf86cd799439012'
const MUG_ID = '507f1f77bcf86cd799439013'

// Products as the route selects them from the database
const lamp = { id: LAMP_ID, name: 'Desk Lamp', stock: 5, currency: 'EUR', stripePriceId: 'price_lamp' }
const chair = { id: CHAIR_ID, name: 'Chair', stock: 2, currency: 'EUR', stripePriceId: 'price_chair' }
const mug = { id: MUG_ID, name: 'Mug', stock: 9, currency: 'GBP', stripePriceId: 'price_mug' }

const productsInDatabase = (...products: object[]) => findProducts.mockResolvedValue(products as never)

const checkoutRequest = (body: unknown) =>
  new NextRequest('http://localhost:3000/api/stripe/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

const STRIPE_URL = 'https://checkout.stripe.com/c/pay/cs_test_123'

beforeAll(() => {
  process.env.APP_BASE_URL = 'http://localhost:3000'
})

beforeEach(() => {
  getSession.mockResolvedValue(fakeSession(['customer'], { sub: 'auth0|buyer', email: 'buyer@example.com' }))
  createCheckoutSession.mockResolvedValue({ url: STRIPE_URL } as never)
})

afterEach(() => {
  jest.restoreAllMocks() // undo the console.error spy
})

describe('POST /api/stripe/checkout: authentication', () => {
  it('answers 401 and touches nothing when nobody is logged in', async () => {
    getSession.mockResolvedValue(null)

    const response = await POST(checkoutRequest({ items: [{ productId: LAMP_ID, quantity: 1 }] }))

    expect(response.status).toBe(401)
    expect(findProducts).not.toHaveBeenCalled()
    expect(createCheckoutSession).not.toHaveBeenCalled()
  })
})

describe('POST /api/stripe/checkout: request validation', () => {
  it('answers 400 when the body is not JSON', async () => {
    const response = await POST(checkoutRequest('{not json'))

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ error: 'Invalid request body.' })
  })

  it.each([
    ['an empty cart', { items: [] }],
    ['no items field', {}],
    ['an invalid product id', { items: [{ productId: 'abc', quantity: 1 }] }],
    ['a quantity of 0', { items: [{ productId: LAMP_ID, quantity: 0 }] }],
    ['a fractional quantity', { items: [{ productId: LAMP_ID, quantity: 1.5 }] }],
    ['a quantity over 99', { items: [{ productId: LAMP_ID, quantity: 100 }] }],
    ['a quantity sent as text', { items: [{ productId: LAMP_ID, quantity: '2' }] }],
    ['more than 50 lines', { items: Array.from({ length: 51 }, () => ({ productId: LAMP_ID, quantity: 1 })) }],
  ])('answers 400 for %s without querying the database', async (_label, body) => {
    const response = await POST(checkoutRequest(body))

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ error: 'Your cart is not valid. Please refresh the page.' })
    expect(findProducts).not.toHaveBeenCalled()
  })
})

describe('POST /api/stripe/checkout: checks against the database', () => {
  it('only loads active products with the ids from the cart', async () => {
    productsInDatabase(lamp, chair)

    await POST(
      checkoutRequest({
        items: [
          { productId: LAMP_ID, quantity: 1 },
          { productId: CHAIR_ID, quantity: 1 },
        ],
      }),
    )

    expect(findProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: [LAMP_ID, CHAIR_ID] }, isActive: true },
      }),
    )
  })

  it('answers 409 when a product is no longer available (deleted or set to draft)', async () => {
    productsInDatabase(lamp) // the chair was not found

    const response = await POST(
      checkoutRequest({
        items: [
          { productId: LAMP_ID, quantity: 1 },
          { productId: CHAIR_ID, quantity: 1 },
        ],
      }),
    )

    expect(response.status).toBe(409)
    await expect(response.json()).resolves.toEqual({
      error: 'Some products are no longer available. Please review your cart.',
    })
    expect(createCheckoutSession).not.toHaveBeenCalled()
  })

  it('answers 409 when the quantity is more than the stock', async () => {
    productsInDatabase(chair) // stock: 2

    const response = await POST(checkoutRequest({ items: [{ productId: CHAIR_ID, quantity: 3 }] }))

    expect(response.status).toBe(409)
    await expect(response.json()).resolves.toEqual({
      error: 'Only 2 of "Chair" in stock. Please update your cart.',
    })
    expect(createCheckoutSession).not.toHaveBeenCalled()
  })

  it('checks the stock against the total of split lines (1 + 2 > 2)', async () => {
    productsInDatabase(chair) // stock: 2

    const response = await POST(
      checkoutRequest({
        items: [
          { productId: CHAIR_ID, quantity: 1 },
          { productId: CHAIR_ID, quantity: 2 },
        ],
      }),
    )

    expect(response.status).toBe(409)
    expect(createCheckoutSession).not.toHaveBeenCalled()
  })

  it('answers 400 when the products have different currencies', async () => {
    productsInDatabase(lamp, mug) // EUR + GBP

    const response = await POST(
      checkoutRequest({
        items: [
          { productId: LAMP_ID, quantity: 1 },
          { productId: MUG_ID, quantity: 1 },
        ],
      }),
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "Products in different currencies can't be paid together.",
    })
    expect(createCheckoutSession).not.toHaveBeenCalled()
  })
})

describe('POST /api/stripe/checkout: Stripe Checkout Session', () => {
  it('creates a payment session with the prices from the database and returns its URL', async () => {
    productsInDatabase(lamp, chair)

    const response = await POST(
      checkoutRequest({
        items: [
          { productId: LAMP_ID, quantity: 2 },
          { productId: CHAIR_ID, quantity: 1 },
        ],
      }),
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ url: STRIPE_URL })
    expect(createCheckoutSession).toHaveBeenCalledWith({
      mode: 'payment',
      line_items: [
        { price: 'price_lamp', quantity: 2 },
        { price: 'price_chair', quantity: 1 },
      ],
      shipping_address_collection: { allowed_countries: [...SHIPPING_COUNTRIES] },
      customer_email: 'buyer@example.com',
      // Contract with ecom-backend: the webhook reads the buyer from this key
      metadata: { auth0UserId: 'auth0|buyer' },
      success_url: 'http://localhost:3000/checkout/success?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: 'http://localhost:3000/cart?checkout=canceled',
    })
  })

  it('asks Stripe to collect a shipping address for the countries we ship to', async () => {
    productsInDatabase(lamp)

    await POST(checkoutRequest({ items: [{ productId: LAMP_ID, quantity: 1 }] }))

    expect(createCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        shipping_address_collection: {
          allowed_countries: expect.arrayContaining(['TR', 'GB']),
        },
      }),
    )
  })

  it('ignores prices sent by the browser', async () => {
    productsInDatabase(lamp)

    await POST(
      checkoutRequest({
        items: [{ productId: LAMP_ID, quantity: 1, price: 'price_hacked', priceCents: 1 }],
      }),
    )

    expect(createCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({ line_items: [{ price: 'price_lamp', quantity: 1 }] }),
    )
  })

  it('merges split lines of the same product into one line item', async () => {
    productsInDatabase(lamp)

    await POST(
      checkoutRequest({
        items: [
          { productId: LAMP_ID, quantity: 1 },
          { productId: LAMP_ID, quantity: 2 },
        ],
      }),
    )

    expect(findProducts).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: [LAMP_ID] }, isActive: true } }),
    )
    expect(createCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({ line_items: [{ price: 'price_lamp', quantity: 3 }] }),
    )
  })

  it('answers 502 with a friendly message when Stripe fails', async () => {
    productsInDatabase(lamp)
    createCheckoutSession.mockRejectedValue(new Error('Stripe is down'))
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})

    const response = await POST(checkoutRequest({ items: [{ productId: LAMP_ID, quantity: 1 }] }))

    expect(response.status).toBe(502)
    await expect(response.json()).resolves.toEqual({ error: 'Could not start the payment. Please try again.' })
    expect(consoleError).toHaveBeenCalled() // the real error is logged for us, not shown to the user
  })

  it('answers 502 when Stripe returns no checkout URL', async () => {
    productsInDatabase(lamp)
    createCheckoutSession.mockResolvedValue({ url: null } as never)
    jest.spyOn(console, 'error').mockImplementation(() => {})

    const response = await POST(checkoutRequest({ items: [{ productId: LAMP_ID, quantity: 1 }] }))

    expect(response.status).toBe(502)
  })
})
