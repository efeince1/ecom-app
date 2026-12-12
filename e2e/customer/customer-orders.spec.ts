import { test, expect, type Page } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y'
import { cleanupE2eOrders, getUserSub, seedOrders } from '../helpers/orders'

// One worker for the whole file: the tests share the seeded orders, and the cleanup of a second
// worker would delete them. Keep every test that needs seeded orders in this file.
test.describe.configure({ mode: 'default' })

let orders: Awaited<ReturnType<typeof seedOrders>>

test.beforeAll(async ({ browser }) => {
  await cleanupE2eOrders() // leftovers of a crashed run

  const page = await browser.newPage() // logged in: uses the storageState of this project
  orders = await seedOrders(await getUserSub(page))
  await page.close()
})

test.afterAll(async () => {
  await cleanupE2eOrders()
})

/** The card of one order in the list. By href: the customer may have other orders too. */
const orderCard = (page: Page, id: string) => page.getByRole('main').locator(`a[href="/orders/${id}"]`)

async function openOrderList(page: Page) {
  await page.goto('/orders')
  await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()
  await expect(orderCard(page, orders.shipped.id)).toBeVisible() // the list streams in later
}

async function openShippedOrder(page: Page) {
  await page.goto(`/orders/${orders.shipped.id}`)
  await expect(page.getByRole('heading', { name: 'Shipping address' })).toBeVisible()
}

test.describe('order list', () => {
  test('lists the orders of the customer, newest first', async ({ page }) => {
    await openOrderList(page)

    const shipped = orderCard(page, orders.shipped.id)
    await expect(shipped).toContainText('Shipped')
    await expect(shipped).toContainText('3 items')
    await expect(shipped).toContainText('€47.48')

    const refunded = orderCard(page, orders.refunded.id)
    await expect(refunded).toContainText('Refunded')
    await expect(refunded).toContainText('€7.99')

    const hrefs = await page
      .getByRole('main')
      .getByRole('listitem')
      .getByRole('link')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    const position = (id: string) => hrefs.indexOf(`/orders/${id}`)
    expect(position(orders.shipped.id)).toBeLessThan(position(orders.refunded.id))
  })

  test("does not list another user's order", async ({ page }) => {
    await openOrderList(page)

    await expect(orderCard(page, orders.someoneElses.id)).toHaveCount(0)
  })
})

test.describe('order detail', () => {
  test('a click in the list opens the order with its items, total, address and progress', async ({ page }) => {
    await openOrderList(page)
    await orderCard(page, orders.shipped.id).click()
    await expect(page).toHaveURL(`/orders/${orders.shipped.id}`)

    const items = page.getByRole('region', { name: 'Items' })
    const lamp = items.getByRole('listitem').filter({ hasText: 'E2E Desk Lamp' })
    await expect(lamp).toContainText('2 × €19.99')
    await expect(lamp).toContainText('€39.98')
    await expect(items.getByRole('listitem').filter({ hasText: 'E2E Coffee Mug' })).toContainText('1 × €12.50')

    // What Stripe charged, not the sum of the items (€52.48)
    await expect(items.getByText('€47.48')).toBeVisible()
    await expect(page.getByText('€52.48')).toHaveCount(0)

    const address = page.getByRole('region', { name: 'Shipping address' })
    for (const line of ['E2E Customer', '1 Test Street', 'Floor 2', '10115 Berlin', 'DE']) {
      await expect(address.getByText(line, { exact: true })).toBeVisible()
    }

    const steps = page.getByRole('list', { name: 'Order progress' }).getByRole('listitem')
    await expect(steps).toHaveText(['Paid', 'Shipped', 'Delivered'])
    await expect(steps.and(page.locator('[aria-current="step"]'))).toHaveText(['Shipped'])
  })

  test('a refunded order shows an explanation instead of the progress', async ({ page }) => {
    await page.goto(`/orders/${orders.refunded.id}`)

    await expect(page.getByText('This order was refunded.')).toBeVisible()
    await expect(page.getByRole('list', { name: 'Order progress' })).toHaveCount(0)
  })

  // The page streams, so the HTTP status is 200 even for a missing order: check what the user sees
  test("another user's order looks like a missing page", async ({ page }) => {
    await page.goto(`/orders/${orders.someoneElses.id}`)

    await expect(page.getByText(/could not be found|not found/i)).toBeVisible()
    await expect(page.getByText('E2E Secret Gift')).toHaveCount(0)
  })

  test('a malformed order id looks like a missing page', async ({ page }) => {
    await page.goto('/orders/abc')

    await expect(page.getByText(/could not be found|not found/i)).toBeVisible()
  })
})

test.describe('order status API (polled by the checkout success page)', () => {
  const bySession = (page: Page, sessionId: string) =>
    page.request.get('/api/orders/by-session', { params: { session_id: sessionId } })

  test('returns the order of the customer', async ({ page }) => {
    const response = await bySession(page, orders.shipped.stripeSessionId)

    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual({ order: { id: orders.shipped.id, status: 'SHIPPED' } })
  })

  test("returns null for another user's Checkout Session", async ({ page }) => {
    const response = await bySession(page, orders.someoneElses.stripeSessionId)

    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual({ order: null })
  })
})

for (const width of [375, 1280]) {
  test.describe(`accessibility at ${width} px`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('order list', async ({ page }, testInfo) => {
      await openOrderList(page)

      await expectNoA11yViolations(page, testInfo)
    })

    test('order detail', async ({ page }, testInfo) => {
      await openShippedOrder(page)

      await expectNoA11yViolations(page, testInfo)
    })
  })
}
