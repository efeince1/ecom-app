import { test, expect } from '@playwright/test'
import { LAMP, mockCartProducts, seedCart } from '../helpers/cart'

test('the checkout API refuses visitors with 401', async ({ request }) => {
  const response = await request.post('/api/stripe/checkout', {
    data: { items: [{ productId: LAMP.id, quantity: 1 }] },
  })

  expect(response.status()).toBe(401)
  expect(await response.json()).toEqual({ error: 'Please log in to continue.' })
})

test('the products API ignores invalid ids', async ({ request }) => {
  const response = await request.get('/api/products?ids=not-an-id,../admin')

  await expect(response).toBeOK()
  expect(await response.json()).toEqual({ products: [] })
})

test('checking out from the cart sends visitors to log in and back to the cart', async ({ page }) => {
  await seedCart(page, [{ productId: LAMP.id, quantity: 2, currency: 'EUR' }])
  await mockCartProducts(page, [LAMP])

  await test.step('the cart shows the product and the subtotal', async () => {
    await page.goto('/cart')

    await expect(page.getByRole('link', { name: LAMP.name })).toBeVisible()
    await expect(page.getByRole('complementary', { name: 'Order summary' })).toContainText('€39.98')
  })

  await test.step('Checkout gets a 401 from the real API and goes to the login page', async () => {
    // Start listening BEFORE the click, otherwise we could miss the request
    const checkoutResponse = page.waitForResponse('**/api/stripe/checkout')
    const loginRequest = page.waitForRequest(
      (request) => {
        const url = new URL(request.url())
        return url.pathname === '/auth/login' && url.searchParams.get('returnTo') === '/cart'
      },
      { timeout: 10_000 },
    )

    await page.getByRole('button', { name: 'Checkout' }).click()

    expect((await checkoutResponse).status()).toBe(401) // not mocked: the real withAuth answered
    await loginRequest
    await expect(page).toHaveURL(/\/u\/login/)
  })
})
