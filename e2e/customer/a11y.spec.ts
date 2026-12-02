import { test, expect } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y'

test('profile page', async ({ page }, testInfo) => {
  await page.goto('/profile')
  await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible()

  await expectNoA11yViolations(page, testInfo)
})

test('profile page showing field errors', async ({ page }, testInfo) => {
  await page.goto('/profile')
  await page.getByLabel('Contact email').fill('not-an-email')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('status')).toHaveText('Please fix the errors below.')

  await expectNoA11yViolations(page, testInfo)
})
