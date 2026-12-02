import path from 'node:path'
import { test, expect } from '@playwright/test'

const IMAGE = path.join(__dirname, '..', 'fixtures', 'product.jpg')

test.beforeEach(async ({ page }) => {
  await page.goto('/admin/products/new')
  await expect(page.getByRole('heading', { name: 'Add new product' })).toBeVisible()
})

test('an empty form is stopped in the browser: an image is required first', async ({ page }) => {
  await page.getByRole('button', { name: 'Create product' }).click()

  await expect(page.getByText('Please add at least one image.')).toBeVisible()
  await expect(page).toHaveURL('/admin/products/new')
})

test('a file that is not an image is rejected before upload', async ({ page }) => {
  await page.getByLabel(/Add images/).setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not an image'),
  })

  await expect(page.getByText('"notes.txt" is not a JPEG, PNG or WebP image.')).toBeVisible()
})

test('the server reports every invalid field', async ({ page }) => {
  await page.getByLabel('Name', { exact: true }).fill('A')
  await page.getByLabel('Description', { exact: true }).fill('Too short')
  await page.getByLabel('Price', { exact: true }).fill('0')
  await page.getByLabel('Stock', { exact: true }).fill('-1')
  // Category stays on "Choose a category"
  await page.getByLabel(/Add images/).setInputFiles(IMAGE)

  await page.getByRole('button', { name: 'Create product' }).click()

  await expect(page.getByRole('status')).toHaveText('Please fix the errors below.')
  await expect(page.getByText('Description must be at least 10 characters')).toBeVisible()
  await expect(page.getByText('Price must be greater than 0')).toBeVisible()
  await expect(page.getByText('Please choose a category')).toBeVisible()
  await expect(page.getByText('Stock must be a whole number (0 or more)')).toBeVisible()

  // The error is connected to its field, so screen readers read it with the input
  const nameInput = page.getByLabel('Name', { exact: true })
  await expect(nameInput).toHaveAttribute('aria-invalid', 'true')
  await expect(nameInput).toHaveAccessibleDescription('Name must be at least 2 characters')

  await expect(page).toHaveURL('/admin/products/new') // nothing was created
})
