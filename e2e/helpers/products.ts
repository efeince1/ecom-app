import { expect, type Page } from '@playwright/test'

/** Unique per run, so parallel runs and leftovers never mix (and easy to spot: "E2E ...") */
export function uniqueProductName(base: string) {
  return `E2E ${base} ${Date.now()}`
}

/** The row of one product in the admin table */
export function productRow(page: Page, name: string) {
  return page.getByRole('row').filter({ hasText: name })
}

/**
 * Waits until the product is really deleted.
 * An open dialog hides the page behind it from role locators (aria-hidden), so the row
 * count is 0 even before the delete: wait until the page is back, then count.
 */
export async function expectProductDeleted(page: Page, name: string) {
  await expect(page.getByRole('heading', { name: 'Products', exact: true })).toBeVisible()
  await expect(productRow(page, name)).toHaveCount(0, { timeout: 30_000 })
}

/** Deletes the product through the admin UI if it still exists (cleanup after a failed test) */
export async function deleteProductIfExists(page: Page, name: string) {
  await page.goto('/admin/products')
  await expect(page.getByRole('heading', { name: 'Products', exact: true })).toBeVisible()

  const row = productRow(page, name)
  if ((await row.count()) === 0) return

  await row.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expectProductDeleted(page, name)
}
