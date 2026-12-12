import { test, expect, type Page } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y'
import { requireEnv } from '../helpers/auth'
import {
  ADMIN_ORDERS,
  cleanupE2eOrders,
  createOrder,
  getUserSub,
  readOrder,
  seedAdminOrders,
} from '../helpers/orders'
import { CUSTOMER_STATE } from '../helpers/paths'

// One worker for the whole file: the tests share the seeded orders, and the cleanup of a second
// worker would delete them. Keep every admin test that needs seeded orders in this file.
test.describe.configure({ mode: 'default' })

const CUSTOMER_EMAIL = requireEnv('E2E_USER_EMAIL')

let customerSub: string
let orders: Awaited<ReturnType<typeof seedAdminOrders>>

test.beforeAll(async ({ browser }) => {
  await cleanupE2eOrders(ADMIN_ORDERS) // leftovers of a crashed run

  // This project is logged in as admin: ask with the customer's saved session
  const customerContext = await browser.newContext({ storageState: CUSTOMER_STATE })
  customerSub = await getUserSub(await customerContext.newPage())
  await customerContext.close()

  orders = await seedAdminOrders(customerSub)
})

test.afterAll(async () => {
  await cleanupE2eOrders(ADMIN_ORDERS)
})

/** The table row of one order. By href: the list shows real orders and those of other specs too. */
const orderRow = (page: Page, id: string) =>
  page.getByRole('row').filter({ has: page.locator(`a[href="/admin/orders/${id}"]`) })

const userRow = (page: Page, email: string) => page.getByRole('row').filter({ hasText: email })

/** The status badge next to the order number */
const statusBadge = (page: Page, label: string) => page.getByRole('main').getByText(label, { exact: true })

const customerOrdersUrl = () => `/admin/orders?${new URLSearchParams({ customer: customerSub })}`

async function openOrder(page: Page, id: string) {
  await page.goto(`/admin/orders/${id}`)
  await expect(page.getByRole('heading', { name: 'Items' })).toBeVisible() // the order streams in later
}

/** Clicks "Mark as ..." and returns the confirmation dialog */
async function openStatusDialog(page: Page, label: string) {
  await page.getByRole('button', { name: label }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toBeVisible()
  return dialog
}

async function changeStatus(page: Page, label: string) {
  const dialog = await openStatusDialog(page, label)
  await dialog.getByRole('button', { name: label }).click()
}

test.describe('order list', () => {
  test('lists the orders of all customers with their email', async ({ page }) => {
    await page.goto('/admin/orders')

    await expect(orderRow(page, orders.paid.id)).toContainText('e2e-customer@example.com')
    await expect(orderRow(page, orders.paid.id)).toContainText('Paid')
    await expect(orderRow(page, orders.shipped.id)).toContainText('e2e-someone-else@example.com')
    await expect(orderRow(page, orders.refunded.id)).toContainText('Review')
  })

  test('the Paid filter hides orders with another status', async ({ page }) => {
    await page.goto('/admin/orders')
    await page.getByRole('navigation', { name: 'Filter orders' }).getByRole('link', { name: 'Paid' }).click()

    await expect(page).toHaveURL('/admin/orders?status=PAID')
    await expect(orderRow(page, orders.shipped.id)).toHaveCount(0)
    await expect(orderRow(page, orders.refunded.id)).toHaveCount(0)
    await expect(orderRow(page, orders.paid.id)).toBeVisible()
  })

  test('the Needs review filter shows only marked orders', async ({ page }) => {
    await page.goto('/admin/orders')
    await page
      .getByRole('navigation', { name: 'Filter orders' })
      .getByRole('link', { name: 'Needs review' })
      .click()

    await expect(page).toHaveURL('/admin/orders?review=1')
    await expect(orderRow(page, orders.paid.id)).toHaveCount(0)
    await expect(orderRow(page, orders.refunded.id)).toBeVisible()
  })

  test('the customer filter shows the orders of one customer until it is cleared', async ({ page }) => {
    await page.goto(customerOrdersUrl())

    await expect(page.getByText(`Orders of ${CUSTOMER_EMAIL}`, { exact: true })).toBeVisible()
    await expect(orderRow(page, orders.paid.id)).toBeVisible()
    await expect(orderRow(page, orders.refunded.id)).toBeVisible()
    await expect(orderRow(page, orders.shipped.id)).toHaveCount(0)

    await page.getByRole('link', { name: 'Clear customer filter' }).click()

    await expect(page).toHaveURL('/admin/orders')
    await expect(orderRow(page, orders.shipped.id)).toBeVisible()
  })

  for (const query of ['status=HACKED', 'page=abc']) {
    test(`?${query} shows the normal list`, async ({ page }) => {
      await page.goto(`/admin/orders?${query}`)

      await expect(orderRow(page, orders.paid.id)).toBeVisible()
      await expect(orderRow(page, orders.shipped.id)).toBeVisible()
      await expect(page.getByRole('link', { name: 'All', exact: true })).toHaveAttribute('aria-current', 'page')
    })
  }
})

test.describe('order status', () => {
  test('a paid order is marked as shipped, then as delivered', async ({ page }) => {
    const { id } = await createOrder(ADMIN_ORDERS, { auth0UserId: customerSub })
    await openOrder(page, id)

    await test.step('Cancel changes nothing', async () => {
      const dialog = await openStatusDialog(page, 'Mark as shipped')
      await dialog.getByRole('button', { name: 'Cancel' }).click()
      await expect(dialog).toBeHidden()
      expect((await readOrder(id)).status).toBe('PAID')
    })

    await test.step('PAID → SHIPPED', async () => {
      await changeStatus(page, 'Mark as shipped')
      await expect(page.getByText('Order marked as shipped.')).toBeVisible()
      await expect(statusBadge(page, 'Shipped')).toBeVisible()
      expect((await readOrder(id)).status).toBe('SHIPPED')
    })

    await test.step('SHIPPED → DELIVERED, the last step', async () => {
      await changeStatus(page, 'Mark as delivered')
      await expect(page.getByText('Order marked as delivered.')).toBeVisible()
      await expect(statusBadge(page, 'Delivered')).toBeVisible()
      await expect(page.getByRole('button', { name: /Mark as/ })).toHaveCount(0)
      expect((await readOrder(id)).status).toBe('DELIVERED')
    })
  })

  test('a refunded order has no status button, but a review alert and a Stripe link', async ({ page }) => {
    await openOrder(page, orders.refunded.id)

    await expect(statusBadge(page, 'Refunded')).toBeVisible()
    await expect(page.getByText('This order needs a review')).toBeVisible()
    await expect(page.getByRole('link', { name: /Open in Stripe/ })).toHaveAttribute(
      'href',
      'https://dashboard.stripe.com/test/payments/pi_e2e_refunded',
    )
    await expect(page.getByRole('button', { name: /Mark as/ })).toHaveCount(0)
  })

  test('a second tab with the old status cannot change the order again', async ({ page, context }) => {
    const { id } = await createOrder(ADMIN_ORDERS, { auth0UserId: customerSub })
    const secondTab = await context.newPage()
    await openOrder(page, id)
    await openOrder(secondTab, id)

    await changeStatus(page, 'Mark as shipped')
    await expect(page.getByText('Order marked as shipped.')).toBeVisible()
    const afterFirstTab = await readOrder(id)
    expect(afterFirstTab.status).toBe('SHIPPED')

    await changeStatus(secondTab, 'Mark as shipped')
    await expect(secondTab.getByText('This order was changed in the meantime. Refresh the page.')).toBeVisible()
    expect(await readOrder(id)).toEqual(afterFirstTab) // same updatedAt: nothing was written
  })
})

test.describe('users', () => {
  test('a search in upper case finds the customer and leads to their orders', async ({ page }) => {
    await page.goto('/admin/users')
    // Without the first and the last letters: the search matches a part of the email
    await page.getByLabel('Search by email').fill(CUSTOMER_EMAIL.slice(1, -2).toUpperCase())
    await page.getByRole('button', { name: 'Search' }).click()

    await expect(page).toHaveURL(/\/admin\/users\?q=/)
    await expect(userRow(page, requireEnv('E2E_ADMIN_EMAIL'))).toHaveCount(0)
    await userRow(page, CUSTOMER_EMAIL).getByRole('link', { name: /^View orders/ }).click()

    await expect(page).toHaveURL(customerOrdersUrl())
    await expect(page.getByText(`Orders of ${CUSTOMER_EMAIL}`, { exact: true })).toBeVisible()
    await expect(orderRow(page, orders.paid.id)).toBeVisible()
  })

  // MongoDB would read it as a broken regular expression if we did not escape it
  test('a search for "(" shows the empty state', async ({ page }) => {
    await page.goto('/admin/users')
    await page.getByLabel('Search by email').fill('(')
    await page.getByRole('button', { name: 'Search' }).click()

    await expect(page.getByText('No users match this search.')).toBeVisible()
  })
})

test.describe('dashboard', () => {
  for (const [title, url, heading] of [
    ['To ship', '/admin/orders?status=PAID', 'Orders'],
    ['Needs review', '/admin/orders?review=1', 'Orders'],
    ['Users', '/admin/users', 'Users'],
  ]) {
    test(`the "${title}" card opens ${url}`, async ({ page }) => {
      await page.goto('/admin')
      await page
        .getByRole('main')
        .getByRole('link')
        .filter({ has: page.getByRole('heading', { name: title }) })
        .click()

      await expect(page).toHaveURL(url)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    })
  }
})

for (const width of [375, 1280]) {
  test.describe(`accessibility at ${width} px`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('dashboard', async ({ page }, testInfo) => {
      await page.goto('/admin')
      await expect(page.getByRole('heading', { name: 'To ship' })).toBeVisible()

      await expectNoA11yViolations(page, testInfo)
    })

    test('order list', async ({ page }, testInfo) => {
      await page.goto('/admin/orders')
      // The table and the cards are both in the DOM: wait for the one this width shows
      await expect(
        page.locator(`a[href="/admin/orders/${orders.refunded.id}"]`).filter({ visible: true }),
      ).toBeVisible()

      await expectNoA11yViolations(page, testInfo)
    })

    test('order detail with the confirmation dialog open', async ({ page }, testInfo) => {
      await openOrder(page, orders.paid.id)
      await expectNoA11yViolations(page, testInfo)

      const dialog = await openStatusDialog(page, 'Mark as shipped')
      // Half-transparent text during the fade-in would fail the contrast rule
      await dialog.evaluate((element) => Promise.all(element.getAnimations().map(({ finished }) => finished)))
      await expectNoA11yViolations(page, testInfo)
    })

    test('order detail with a review alert', async ({ page }, testInfo) => {
      await openOrder(page, orders.refunded.id)

      await expectNoA11yViolations(page, testInfo)
    })

    test('users', async ({ page }, testInfo) => {
      await page.goto('/admin/users')
      await expect(page.getByText(CUSTOMER_EMAIL).filter({ visible: true }).first()).toBeVisible()

      await expectNoA11yViolations(page, testInfo)
    })
  })
}
