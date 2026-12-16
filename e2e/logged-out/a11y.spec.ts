import { test, expect, type Page } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y'
import { LAMP, MUG, mockCartProducts, seedCart } from '../helpers/cart'

/** The heading shows first and the products stream in later: wait for both, not the skeleton */
async function openHomePage(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByText('Loading products...')).toHaveCount(0)
}

test('home page', async ({ page }, testInfo) => {
  await openHomePage(page)

  await expectNoA11yViolations(page, testInfo)
})

test.describe('dark mode', () => {
  test.use({ colorScheme: 'dark' })

  test('home page', async ({ page }, testInfo) => {
    await openHomePage(page)

    await expectNoA11yViolations(page, testInfo)
  })
})

test('product page', async ({ page }, testInfo) => {
  await openHomePage(page)
  // By href: <main> also holds the category links, and the navbar links are list items too
  const firstProduct = page.getByRole('main').locator('a[href^="/products/"]').first()
  test.skip((await firstProduct.count()) === 0, 'No active products in the shop')

  await firstProduct.click()
  await expect(page).toHaveURL(/\/products\/[a-f\d]{24}$/) // the home page has an h1 too
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await expectNoA11yViolations(page, testInfo)
})

test('cart with items', async ({ page }, testInfo) => {
  await seedCart(page, [
    { productId: LAMP.id, quantity: 1, currency: 'EUR' },
    { productId: MUG.id, quantity: 2, currency: 'EUR' },
  ])
  await mockCartProducts(page, [LAMP, MUG])
  await page.goto('/cart')
  await expect(page.getByRole('link', { name: LAMP.name })).toBeVisible()

  await expectNoA11yViolations(page, testInfo)
})

test('access denied page', async ({ page }, testInfo) => {
  await page.goto('/unauthorized')
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()

  await expectNoA11yViolations(page, testInfo)
})
