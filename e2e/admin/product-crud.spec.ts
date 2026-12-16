import path from 'node:path'
import { test, expect } from '@playwright/test'
import { deleteProductIfExists, expectProductDeleted, productRow, uniqueProductName } from '../helpers/products'

const IMAGE = path.join(__dirname, '..', 'fixtures', 'product.jpg')

test.describe('admin: product lifecycle', () => {
  const name = uniqueProductName('Test Lamp')

  // Runs even when the test fails halfway: no test products left behind
  test.afterEach(async ({ page }) => {
    await deleteProductIfExists(page, name)
  })

  test('create, show in the shop, update, set to draft and delete a product', async ({ page }) => {
    // Image upload + Stripe + database, several times: much slower than a normal test
    test.setTimeout(120_000)

    let productId = ''

    await test.step('create the product', async () => {
      await page.goto('/admin/products')
      await page.getByRole('link', { name: 'Add product' }).click()
      await expect(page.getByRole('heading', { name: 'Add new product' })).toBeVisible()

      await page.getByLabel('Name', { exact: true }).fill(name)
      await page.getByLabel('Description', { exact: true }).fill('A warm LED desk lamp created by an e2e test.')
      await page.getByLabel('Category', { exact: true }).selectOption('HOME')
      await page.getByLabel('Stock', { exact: true }).fill('7')
      await page.getByLabel('Price', { exact: true }).fill('19.90')
      await page.getByLabel('Currency', { exact: true }).selectOption('EUR')
      await page.getByLabel(/Add images/).setInputFiles(IMAGE)
      await expect(page.getByRole('img', { name: 'New image: product.jpg' })).toBeVisible() // preview
      await page.getByLabel('Active (visible in the store)').check()

      await page.getByRole('button', { name: 'Create product' }).click()

      // Upload to Blob, create in Stripe, save to MongoDB, then redirect
      await expect(page).toHaveURL('/admin/products', { timeout: 30_000 })
    })

    await test.step('the new product is in the admin table', async () => {
      const row = productRow(page, name)
      await expect(row).toContainText('Home')
      await expect(row).toContainText('€19.90')
      await expect(row).toContainText('7')
      await expect(row).toContainText('Active')
      await expect(row.locator('img')).toHaveAttribute('src', /blob\.vercel-storage\.com/)

      const editHref = await row.getByRole('link', { name: 'Edit' }).getAttribute('href')
      expect(editHref).toMatch(/^\/admin\/products\/[a-f\d]{24}\/edit$/)
      productId = editHref!.split('/')[3]
    })

    await test.step('customers see it in the shop', async () => {
      await page.goto('/')
      await expect(page.getByRole('link', { name })).toBeVisible()

      await page.goto(`/products/${productId}`)
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
      await expect(page.getByText('€19.90')).toBeVisible()
      await expect(page.getByText('7 in stock')).toBeVisible()
      await expect(page.getByRole('img', { name })).toBeVisible()
    })

    await test.step('update the price and the stock', async () => {
      await page.goto('/admin/products')
      await productRow(page, name).getByRole('link', { name: 'Edit' }).click()
      // First visit of this page: the dev server compiles it while other tests run
      await expect(page.getByRole('heading', { name: 'Edit product' })).toBeVisible({ timeout: 30_000 })

      // The form shows the saved values (cents → "19.90")
      await expect(page.getByLabel('Price', { exact: true })).toHaveValue('19.90')
      await expect(page.getByLabel('Stock', { exact: true })).toHaveValue('7')

      await page.getByLabel('Price', { exact: true }).fill('24.50')
      await page.getByLabel('Stock', { exact: true }).fill('3')
      await page.getByRole('button', { name: 'Save changes' }).click()

      await expect(page).toHaveURL('/admin/products', { timeout: 30_000 })
      await expect(productRow(page, name)).toContainText('€24.50')
    })

    await test.step('customers see the new price', async () => {
      await page.goto(`/products/${productId}`)
      await expect(page.getByText('€24.50')).toBeVisible()
      await expect(page.getByText('3 in stock')).toBeVisible()
    })

    await test.step('set the product to draft: it disappears from the shop', async () => {
      await page.goto(`/admin/products/${productId}/edit`)
      await page.getByLabel('Active (visible in the store)').uncheck()
      await page.getByRole('button', { name: 'Save changes' }).click()

      await expect(page).toHaveURL('/admin/products', { timeout: 30_000 })
      await expect(productRow(page, name)).toContainText('Draft')

      await page.goto(`/products/${productId}`)
      await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
    })

    await test.step('delete the product', async () => {
      await page.goto('/admin/products')
      const row = productRow(page, name)
      await row.getByRole('button', { name: 'Delete' }).click()

      const dialog = page.getByRole('alertdialog')
      await expect(dialog).toContainText(name)
      await expect(dialog).toContainText('This action cannot be undone.')
      await dialog.getByRole('button', { name: 'Delete' }).click()

      // Archive in Stripe, delete images and the database record
      await expectProductDeleted(page, name)
    })

    await test.step('the product is gone everywhere', async () => {
      await page.goto(`/admin/products/${productId}/edit`)
      await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
    })
  })
})
