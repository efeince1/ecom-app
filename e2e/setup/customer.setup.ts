import { test as setup, expect } from '@playwright/test'
import { loginWithAuth0, requireEnv, saveSession } from '../helpers/auth'
import { CUSTOMER_STATE } from '../helpers/paths'

setup('log in as customer', async ({ page }) => {
  await page.goto('/profile') // the proxy sends us to Auth0 with returnTo=/profile
  await loginWithAuth0(page, requireEnv('E2E_USER_EMAIL'), requireEnv('E2E_USER_PASSWORD'))

  await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible()
  // getCurrentUser() saves the role from Auth0 to the database and the page shows it
  await expect(
    page.getByText('Role: customer'),
    'E2E_USER_EMAIL must be a standard user: remove the "admin" role in Auth0',
  ).toBeVisible()

  await saveSession(page, CUSTOMER_STATE)
})
