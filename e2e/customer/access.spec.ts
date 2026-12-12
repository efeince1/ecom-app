import { test, expect } from '@playwright/test'

test('the customer starts logged in and can open the profile page', async ({ page }) => {
  await page.goto('/profile')

  await expect(page).toHaveURL('/profile')
  await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible()
})

for (const path of ['/admin', '/admin/products/new', '/admin/orders', '/admin/users']) {
  test(`the customer is sent from ${path} to /unauthorized`, async ({ page }) => {
    await page.goto(path)

    await expect(page).toHaveURL('/unauthorized')
    await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
  })
}

test('the customer sees no admin link in the navbar', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('link', { name: 'Cart', exact: true })).toBeVisible() // page is ready
  await expect(page.getByRole('link', { name: 'Admin', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Login' })).toHaveCount(0) // logged in: no Login link
})

test('the API sees the customer as logged in (empty cart → 400, not 401)', async ({ request }) => {
  // The request fixture uses this project's saved cookies too
  const response = await request.post('/api/stripe/checkout', { data: { items: [] } })

  expect(response.status()).toBe(400)
})
