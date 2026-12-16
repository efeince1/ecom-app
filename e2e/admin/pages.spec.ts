import { test, expect } from '@playwright/test'

test.describe('admin page titles', () => {
  for (const [url, title] of [
    ['/admin', 'Admin dashboard | MiniCommerce'],
    ['/admin/orders', 'Orders | MiniCommerce'],
    ['/admin/users', 'Users | MiniCommerce'],
    ['/admin/products', 'Products | MiniCommerce'],
    ['/admin/products/new', 'New product | MiniCommerce'],
  ]) {
    test(`${url} is called "${title}"`, async ({ page }) => {
      await page.goto(url)

      await expect(page).toHaveTitle(title)
    })
  }
})

// The pages stream, so the HTTP status is 200 even for a missing record: check what the user sees
test.describe('admin not-found cases', () => {
  for (const url of [
    '/admin/orders/abc',
    '/admin/orders/507f1f77bcf86cd799439011', // well-formed, but no such order
    '/admin/products/abc/edit',
  ]) {
    test(`${url} shows the custom 404`, async ({ page }) => {
      await page.goto(url)

      await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible()
    })
  }
})
