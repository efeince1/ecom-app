import { test, expect } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y'

for (const [path, heading] of [
  ['/admin', 'Admin Dashboard'],
  ['/admin/products', 'Products'],
  ['/admin/products/new', 'Add new product'],
] as const) {
  test(`${path}`, async ({ page }, testInfo) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()

    await expectNoA11yViolations(page, testInfo)
  })
}
