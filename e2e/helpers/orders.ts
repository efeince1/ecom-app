import { randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import { expect, type Page } from '@playwright/test'

// Marks our test orders. There is no separate test database, so the cleanup deletes
// ONLY orders whose Checkout Session id starts with this (real ones: cs_test_ / cs_live_).
const E2E_SESSION_PREFIX = 'cs_e2e_'

const DAY_MS = 24 * 60 * 60 * 1000

const prisma = new PrismaClient() // DATABASE_URL is loaded in playwright.config.ts

const newSessionId = () => `${E2E_SESSION_PREFIX}${randomUUID()}`

/** The Auth0 user id of the logged-in user: the owner of the orders we create */
export async function getUserSub(page: Page): Promise<string> {
  const response = await page.request.get('/auth/profile')
  await expect(response).toBeOK()

  const { sub } = (await response.json()) as { sub?: string }
  if (!sub) throw new Error('/auth/profile returned no sub')
  return sub
}

/** Deletes the orders of this and of earlier (crashed) runs. Never touches other orders. */
export async function cleanupE2eOrders() {
  await prisma.order.deleteMany({ where: { stripeSessionId: { startsWith: E2E_SESSION_PREFIX } } })
  await prisma.$disconnect() // reconnects by itself on the next query
}

export async function seedOrders(customerSub: string) {
  const select = { id: true, stripeSessionId: true }
  const now = Date.now()

  const shipped = await prisma.order.create({
    data: {
      stripeSessionId: newSessionId(),
      auth0UserId: customerSub,
      customerEmail: 'e2e-customer@example.com',
      status: 'SHIPPED',
      currency: 'EUR',
      items: [
        { productId: '507f1f77bcf86cd799439011', name: 'E2E Desk Lamp', priceCents: 1999, quantity: 2 },
        { productId: '507f1f77bcf86cd799439012', name: 'E2E Coffee Mug', priceCents: 1250, quantity: 1 },
      ],
      amountTotal: 4748, // the items add up to 5248: as if Stripe applied a 5.00 discount
      shippingName: 'E2E Customer',
      shippingAddress: {
        line1: '1 Test Street',
        line2: 'Floor 2',
        city: 'Berlin',
        postalCode: '10115',
        country: 'DE',
      },
      createdAt: new Date(now),
    },
    select,
  })

  const refunded = await prisma.order.create({
    data: {
      stripeSessionId: newSessionId(),
      auth0UserId: customerSub,
      customerEmail: 'e2e-customer@example.com',
      status: 'REFUNDED',
      currency: 'EUR',
      items: [{ productId: '507f1f77bcf86cd799439013', name: 'E2E Notebook', priceCents: 799, quantity: 1 }],
      amountTotal: 799,
      createdAt: new Date(now - DAY_MS),
    },
    select,
  })

  const someoneElses = await prisma.order.create({
    data: {
      stripeSessionId: newSessionId(),
      auth0UserId: 'auth0|e2e-someone-else',
      customerEmail: 'e2e-someone-else@example.com',
      status: 'PAID',
      currency: 'EUR',
      items: [{ productId: '507f1f77bcf86cd799439014', name: 'E2E Secret Gift', priceCents: 9900, quantity: 1 }],
      amountTotal: 9900,
      createdAt: new Date(now),
    },
    select,
  })

  return { shipped, refunded, someoneElses }
}
