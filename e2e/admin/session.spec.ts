import { test, expect } from '@playwright/test'

test('the admin starts logged in and sees the admin area', async ({ page }) => {
  await page.goto('/admin')

  // No Auth0 page in between: the saved session is used
  await expect(page).toHaveURL('/admin')
  await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Admin', exact: true })).toBeVisible()
})
