import { test as setup, expect } from '@playwright/test'
import { loginWithAuth0, requireEnv, saveSession } from '../helpers/auth'
import { ADMIN_STATE } from '../helpers/paths'

setup('log in as admin', async ({ page }) => {
  const email = requireEnv('E2E_ADMIN_EMAIL')

  await page.goto('/admin') // the proxy sends us to Auth0 with returnTo=/admin
  await loginWithAuth0(page, email, requireEnv('E2E_ADMIN_PASSWORD'))

  // returnTo brings an admin back to the dashboard; a non-admin lands on /unauthorized
  const dashboard = page.getByRole('heading', { name: 'Admin Dashboard' })
  const accessDenied = page.getByRole('heading', { name: 'Access denied' })
  await expect(dashboard.or(accessDenied)).toBeVisible()

  if (await accessDenied.isVisible()) {
    throw new Error(
      `${email} logged in but is not an admin. ` +
        'Assign the "admin" role in Auth0 (User Management → Users → Roles).',
    )
  }

  // The dashboard shows who is logged in: make sure it is the right user
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible()

  await saveSession(page, ADMIN_STATE)
})
