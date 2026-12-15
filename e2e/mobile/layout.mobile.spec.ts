import { test, expect, type Page } from '@playwright/test'
import { LAMP, mockCartProducts, seedCart } from '../helpers/cart'
import { CUSTOMER_STATE } from '../helpers/paths'

// Runs in the "mobile" project (a phone: small touch screen). See playwright.config.ts.

const MIN_TAP_SIZE = 44 // px, the usual minimum for a finger

/**
 * The page fits the screen: nothing sticks out to the side.
 * Compared with the configured viewport, not window.innerWidth: a phone browser widens its
 * layout viewport (and innerWidth) when content is too wide, which would hide the problem.
 */
async function expectNoHorizontalOverflow(page: Page) {
  const viewportWidth = page.viewportSize()!.width
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)

  expect(scrollWidth, 'page width').toBeLessThanOrEqual(viewportWidth)
}

/** The first product on the home page (the catalog changes, so no fixed id) */
async function openFirstProduct(page: Page) {
  await page.goto('/')
  await page.locator('main a[href^="/products/"]').first().click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

test.describe('logged out', () => {
  test('home, product and cart fit the screen', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome to MiniCommerce' })).toBeVisible()
    await expectNoHorizontalOverflow(page)

    await openFirstProduct(page)
    await expectNoHorizontalOverflow(page)

    await seedCart(page, [{ productId: LAMP.id, quantity: 2, currency: LAMP.currency }])
    await mockCartProducts(page, [LAMP])
    await page.goto('/cart')
    await expect(page.getByRole('link', { name: LAMP.name })).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })

  test('the menu opens, closes with Escape and reports its state', async ({ page }) => {
    await page.goto('/')
    // While the menu is open, the page behind it (and this button) is hidden from role queries
    const menuButton = page.locator('button[aria-label="Open menu"]')
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')

    await menuButton.click()
    const menu = page.getByRole('dialog', { name: 'Menu' })
    await expect(menu).toBeVisible()
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true')
    await expect(menuButton).toHaveAttribute('aria-controls', (await menu.getAttribute('id'))!)

    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await expect(menuButton).toBeFocused()
  })

  test('the menu closes after a link is chosen', async ({ page }) => {
    await page.goto('/')
    await page.locator('button[aria-label="Open menu"]').click()

    await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Cart', exact: true }).click()

    await expect(page).toHaveURL('/cart')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('Add to cart and Checkout are big enough to tap', async ({ page }) => {
    await openFirstProduct(page)
    const addToCart = await page.getByRole('button', { name: 'Add to cart' }).boundingBox()
    expect(addToCart!.height, 'Add to cart height').toBeGreaterThanOrEqual(MIN_TAP_SIZE)

    await seedCart(page, [{ productId: LAMP.id, quantity: 1, currency: LAMP.currency }])
    await mockCartProducts(page, [LAMP])
    await page.goto('/cart')
    const checkout = await page.getByRole('button', { name: 'Checkout' }).boundingBox()
    expect(checkout!.height, 'Checkout height').toBeGreaterThanOrEqual(MIN_TAP_SIZE)
  })
})

test.describe('customer', () => {
  test.use({ storageState: CUSTOMER_STATE })

  test('my orders and profile fit the screen', async ({ page }) => {
    await page.goto('/orders')
    await expect(page.getByRole('heading', { level: 1, name: 'My orders' })).toBeVisible()
    await expectNoHorizontalOverflow(page)

    await page.goto('/profile')
    await expect(page.getByRole('heading', { level: 1, name: 'My Profile' })).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })

  test('profile fields use at least 16 px text (phones zoom into smaller fields)', async ({ page }) => {
    await page.goto('/profile')
    await expect(page.getByRole('heading', { level: 1, name: 'My Profile' })).toBeVisible()

    const fields = page.locator('main form').locator('input:not([type=hidden]), select, textarea')
    expect(await fields.count()).toBeGreaterThan(0)

    const fontSizes = await fields.evaluateAll((elements) =>
      elements.map((element) => ({
        name: element.getAttribute('name'),
        fontSize: parseFloat(getComputedStyle(element).fontSize),
      })),
    )
    for (const { name, fontSize } of fontSizes) {
      expect(fontSize, `font size of "${name}"`).toBeGreaterThanOrEqual(16)
    }
  })
})
