import { randomUUID } from 'node:crypto'
import { PrismaClient, type Prisma } from '@prisma/client'
import { expect, type Page } from '@playwright/test'

// Marks our test orders. There is no separate test database, so the cleanup deletes
// ONLY orders whose Checkout Session id starts with one of these (real ones: cs_test_ / cs_live_).
// One prefix per spec file: the projects run in parallel, and the cleanup of one spec
// must not delete the orders of another.
export const CUSTOMER_ORDERS = 'cs_e2e_customer_'
export const ADMIN_ORDERS = 'cs_e2e_admin_'
type OrderPrefix = typeof CUSTOMER_ORDERS | typeof ADMIN_ORDERS

type OrderData = Partial<Omit<Prisma.OrderCreateInput, 'stripeSessionId'>> & { auth0UserId: string }

const SOMEONE_ELSE = 'auth0|e2e-someone-else'

const SHIPPING_ADDRESS = {
  line1: '1 Test Street',
  line2: 'Floor 2',
  city: 'Berlin',
  postalCode: '10115',
  country: 'DE',
}

const DAY_MS = 24 * 60 * 60 * 1000

const prisma = new PrismaClient() // DATABASE_URL is loaded in playwright.config.ts

/** The Auth0 user id of the logged-in user: the owner of the orders we create */
export async function getUserSub(page: Page): Promise<string> {
  const response = await page.request.get('/auth/profile')
  await expect(response).toBeOK()

  const { sub } = (await response.json()) as { sub?: string }
  if (!sub) throw new Error('/auth/profile returned no sub')
  return sub
}

/** Deletes the orders of one spec, also from earlier (crashed) runs. Never touches other orders. */
export async function cleanupE2eOrders(prefix: OrderPrefix) {
  await prisma.order.deleteMany({ where: { stripeSessionId: { startsWith: prefix } } })
  await prisma.$disconnect() // reconnects by itself on the next query
}

/** Creates one order; `data` overrides single fields. Deleted by the cleanup of the same prefix. */
export async function createOrder(prefix: OrderPrefix, data: OrderData) {
  return prisma.order.create({
    data: {
      customerEmail: 'e2e-customer@example.com',
      status: 'PAID',
      currency: 'EUR',
      items: [{ productId: '507f1f77bcf86cd799439013', name: 'E2E Notebook', priceCents: 799, quantity: 1 }],
      amountTotal: 799,
      ...data,
      stripeSessionId: `${prefix}${randomUUID()}`,
    },
    select: { id: true, stripeSessionId: true },
  })
}

/** What the database says, e.g. after a status change in the browser */
export async function readOrder(id: string) {
  return prisma.order.findUniqueOrThrow({ where: { id }, select: { status: true, updatedAt: true } })
}

/** The orders of customer-orders.spec.ts */
export async function seedCustomerOrders(customerSub: string) {
  const prefix = CUSTOMER_ORDERS
  const now = Date.now()

  const shipped = await createOrder(prefix, {
    auth0UserId: customerSub,
    status: 'SHIPPED',
    items: [
      { productId: '507f1f77bcf86cd799439011', name: 'E2E Desk Lamp', priceCents: 1999, quantity: 2 },
      { productId: '507f1f77bcf86cd799439012', name: 'E2E Coffee Mug', priceCents: 1250, quantity: 1 },
    ],
    amountTotal: 4748, // the items add up to 5248: as if Stripe applied a 5.00 discount
    shippingName: 'E2E Customer',
    shippingAddress: SHIPPING_ADDRESS,
    createdAt: new Date(now),
  })

  const refunded = await createOrder(prefix, {
    auth0UserId: customerSub,
    status: 'REFUNDED',
    createdAt: new Date(now - DAY_MS),
  })

  const someoneElses = await createOrder(prefix, {
    auth0UserId: SOMEONE_ELSE,
    customerEmail: 'e2e-someone-else@example.com',
    items: [{ productId: '507f1f77bcf86cd799439014', name: 'E2E Secret Gift', priceCents: 9900, quantity: 1 }],
    amountTotal: 9900,
    createdAt: new Date(now),
  })

  return { shipped, refunded, someoneElses }
}

/** The orders of admin-orders.spec.ts. Tests that change a status create their own order. */
export async function seedAdminOrders(customerSub: string) {
  const prefix = ADMIN_ORDERS

  const paid = await createOrder(prefix, {
    auth0UserId: customerSub,
    shippingName: 'E2E Customer',
    shippingAddress: SHIPPING_ADDRESS,
  })

  const shipped = await createOrder(prefix, {
    auth0UserId: SOMEONE_ELSE,
    customerEmail: 'e2e-someone-else@example.com',
    status: 'SHIPPED',
  })

  const refunded = await createOrder(prefix, {
    auth0UserId: customerSub,
    status: 'REFUNDED',
    needsReview: true,
    stripePaymentIntentId: 'pi_e2e_refunded',
  })

  return { paid, shipped, refunded }
}
