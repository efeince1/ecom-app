import { test, expect } from '@playwright/test'
import { requireEnv } from '../helpers/auth'

test.beforeEach(async ({ page }) => {
  await page.goto('/profile')
  await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible()
})

test('shows the profile of the logged-in customer', async ({ page }) => {
  await expect(page.getByText('Role: customer')).toBeVisible()
  // Our tests never change the contact email, so it is still the login email
  await expect(page.getByLabel('Contact email')).toHaveValue(requireEnv('E2E_USER_EMAIL'))
})

test('saves the name and the shipping address', async ({ page }) => {
  const run = Date.now()
  const profile = {
    'Full name': `E2E Customer ${run}`,
    'Address line 1': `${run} Test Street`,
    City: 'Istanbul',
    'Postal code': '34000',
    Country: 'Turkey',
  }

  for (const [label, value] of Object.entries(profile)) {
    await page.getByLabel(label, { exact: true }).fill(value)
  }
  await page.getByRole('button', { name: 'Save changes' }).click()

  await expect(page.getByRole('status')).toHaveText('Profile updated successfully.')

  // Saved in the database: still there after a reload
  await page.reload()
  for (const [label, value] of Object.entries(profile)) {
    await expect(page.getByLabel(label, { exact: true }), `${label} after reload`).toHaveValue(value)
  }
})

test('shows field errors and keeps what the customer typed', async ({ page }) => {
  await page.getByLabel('Contact email').fill('not-an-email')
  await page.getByLabel('City', { exact: true }).fill('')
  await page.getByRole('button', { name: 'Save changes' }).click()

  await expect(page.getByRole('status')).toHaveText('Please fix the errors below.')

  const email = page.getByLabel('Contact email')
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription('Please enter a valid email address')
  await expect(page.getByLabel('City', { exact: true })).toHaveAccessibleDescription('City is required')

  await expect(email).toHaveValue('not-an-email') // the form keeps the input after a failed save
})
