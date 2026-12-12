import { test, expect } from '@playwright/test'

const PROTECTED_PAGES = [
  '/profile',
  '/admin',
  '/admin/products/new',
  '/admin/orders',
  '/admin/orders/507f1f77bcf86cd799439011',
  '/admin/users',
  '/orders',
  '/orders/507f1f77bcf86cd799439011', // the proxy never looks the order up
]
const PUBLIC_PAGES = ['/', '/cart', '/unauthorized']

test.describe('protected pages, logged out', () => {
  for (const path of PROTECTED_PAGES) {
    test(`${path} redirects to /auth/login and remembers the page`, async ({ request }) => {
      // Don't follow the redirect: we want to see the proxy's own answer
      const response = await request.get(path, { maxRedirects: 0 })

      expect(response.status()).toBe(307)
      const location = new URL(response.headers()['location'], 'http://localhost:3000')
      expect(location.pathname).toBe('/auth/login')
      expect(location.searchParams.get('returnTo')).toBe(path)
    })

    test(`${path} ends on the Auth0 login page`, async ({ page }) => {
      await page.goto(path)

      await expect(page).toHaveURL(/\/u\/login/)
      await expect(page.getByRole('textbox', { name: 'Email address' })).toBeVisible()
      await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible()
    })
  }
})

test('the order status API refuses visitors with 401', async ({ request }) => {
  const response = await request.get('/api/orders/by-session?session_id=cs_test_123')

  expect(response.status()).toBe(401)
})

test.describe('public pages, logged out', () => {
  for (const path of PUBLIC_PAGES) {
    test(`${path} is open to everyone`, async ({ page }) => {
      const response = await page.goto(path)

      expect(response?.status()).toBe(200)
      await expect(page).toHaveURL(path)
    })
  }
})
