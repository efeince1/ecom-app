import { test, expect } from '@playwright/test'
import { LAMP, MUG, mockCartProducts, seedCart } from '../helpers/cart'

const summary = (page: import('@playwright/test').Page) =>
  page.getByRole('complementary', { name: 'Order summary' })

test('the customer can change quantities and remove items in the cart', async ({ page }) => {
  await seedCart(page, [
    { productId: LAMP.id, quantity: 1, currency: 'EUR' },
    { productId: MUG.id, quantity: 2, currency: 'EUR' },
  ])
  await mockCartProducts(page, [LAMP, MUG])

  await page.goto('/cart')
  await expect(summary(page)).toContainText('€44.99') // 19.99 + 2 × 12.50
  await expect(page.getByRole('link', { name: 'Cart, 3 items' })).toBeVisible()

  await page
    .getByRole('group', { name: `Quantity of ${LAMP.name}` })
    .getByRole('button', { name: 'Increase quantity' })
    .click()
  await expect(summary(page)).toContainText('€64.98') // 2 × 19.99 + 2 × 12.50
  await expect(page.getByRole('link', { name: 'Cart, 4 items' })).toBeVisible()

  await page.getByRole('button', { name: `Remove ${MUG.name} from cart` }).click()
  await expect(page.getByRole('link', { name: MUG.name })).toHaveCount(0)
  await expect(summary(page)).toContainText('€39.98')
  await expect(page.getByRole('link', { name: 'Cart, 2 items' })).toBeVisible()
})

test('checkout sends only ids and quantities, then goes to Stripe', async ({ page }) => {
  await seedCart(page, [{ productId: LAMP.id, quantity: 2, currency: 'EUR' }])
  await mockCartProducts(page, [LAMP])

  // Catch the checkout request (browser → our API) and answer with a fake Stripe URL
  let checkoutBody: unknown
  await page.route('**/api/stripe/checkout', async (route) => {
    checkoutBody = route.request().postDataJSON()
    await route.fulfill({ json: { url: 'https://checkout.stripe.com/c/pay/cs_test_e2e' } })
  })
  // ...and the Stripe page itself, so the test never leaves our control
  await page.route('https://checkout.stripe.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Stripe Checkout (mocked)</h1>' }),
  )

  await page.goto('/cart')
  await page.getByRole('button', { name: 'Checkout' }).click()

  await expect(page).toHaveURL(/checkout\.stripe\.com\/c\/pay\/cs_test_e2e/)
  await expect(page.getByRole('heading', { name: 'Stripe Checkout (mocked)' })).toBeVisible()
  // No prices from the browser: the server looks them up
  expect(checkoutBody).toEqual({ items: [{ productId: LAMP.id, quantity: 2 }] })
})

test('the real checkout API refuses a product that does not exist', async ({ page }) => {
  // The cart page thinks the product exists (mocked), but the database does not have it
  await seedCart(page, [{ productId: LAMP.id, quantity: 1, currency: 'EUR' }])
  await mockCartProducts(page, [LAMP])

  await page.goto('/cart')
  const checkoutResponse = page.waitForResponse('**/api/stripe/checkout')
  await page.getByRole('button', { name: 'Checkout' }).click()

  expect((await checkoutResponse).status()).toBe(409) // real route, real database, no Stripe call
  await expect(summary(page).getByRole('alert')).toHaveText(
    'Some products are no longer available. Please review your cart.',
  )
  await expect(page).toHaveURL('/cart')
  await expect(page.getByRole('button', { name: 'Checkout' })).toBeEnabled() // can try again
})
