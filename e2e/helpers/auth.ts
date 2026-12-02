import fs from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { AUTH_DIR } from './paths'

/** Reads a required value from .env.local and explains what to do when it is missing */
export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`${name} is not set. Add it to .env.local (see .env.example).`)
  }
  return value
}

/**
 * Fills in Auth0's Universal Login page and comes back to the app.
 * Call it after navigating to a protected page (the proxy sends us to Auth0).
 */
export async function loginWithAuth0(page: Page, email: string, password: string) {
  await expect(page).toHaveURL(/\/u\/login/)

  await page.getByRole('textbox', { name: 'Email address' }).fill(email)
  await page.getByRole('textbox', { name: 'Password' }).fill(password)
  await page.getByRole('button', { name: 'Continue', exact: true }).click()

  // After "Continue" one of three things happens:
  const consent = page.getByRole('button', { name: 'Accept' }) // first login of this user on localhost
  const loginError = page.getByText(/wrong email or password|blocked/i) // bad credentials or locked user
  const backInApp = page.getByRole('link', { name: 'MiniCommerce', exact: true }) // our navbar logo

  await expect(consent.or(loginError).or(backInApp)).toBeVisible({ timeout: 30_000 })

  if (await loginError.isVisible()) {
    throw new Error(
      `Auth0 refused the login for ${email}. Check the E2E_* values in .env.local ` +
        '(too many wrong attempts block the user for a while).',
    )
  }

  if (await consent.isVisible()) {
    await consent.click()
  }

  await expect(backInApp).toBeVisible({ timeout: 30_000 })
}

/** Saves the browser's cookies and localStorage, so other tests start logged in */
export async function saveSession(page: Page, file: string) {
  fs.mkdirSync(AUTH_DIR, { recursive: true })
  await page.context().storageState({ path: file })
}
