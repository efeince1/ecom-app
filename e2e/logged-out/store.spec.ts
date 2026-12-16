import { test, expect, type Page } from '@playwright/test'
import { disconnectCatalog, findActiveProduct, findDraftProduct } from '../helpers/catalog'

// Same labels as CATEGORY_LABELS in src/lib/products.ts
const CATEGORY_LABELS: Record<string, string> = {
  ELECTRONICS: 'Electronics',
  CLOTHING: 'Clothing',
  HOME: 'Home',
  SPORTS: 'Sports',
  OTHER: 'Other',
}

test.afterAll(async () => {
  await disconnectCatalog()
})

/** The product cards of the home page */
const productCards = (page: Page) => page.getByRole('main').locator('a[href^="/products/"]')
const categoryLinks = (page: Page) => page.getByRole('navigation', { name: 'Categories' }).getByRole('link')

test.describe('category filter and search', () => {
  test('a category link filters the grid and is marked as the current one', async ({ page }) => {
    const product = await findActiveProduct()
    const label = CATEGORY_LABELS[product.category]

    await page.goto('/')
    await expect(categoryLinks(page).and(page.locator('[aria-current="page"]'))).toHaveText('All')

    await categoryLinks(page).filter({ hasText: new RegExp(`^${label}$`) }).click()

    await expect(page).toHaveURL(`/?category=${product.category}`)
    await expect(categoryLinks(page).and(page.locator('[aria-current="page"]'))).toHaveText(label)
    await expect(page.locator(`main a[href="/products/${product.id}"]`)).toBeVisible()

    // The first line of every card is its category
    const categories = await productCards(page).evaluateAll((cards) =>
      cards.map((card) => card.querySelector('p')?.textContent),
    )
    expect(categories.length).toBeGreaterThan(0)
    expect(new Set(categories)).toEqual(new Set([label]))
    await expect(page.getByText(`${categories.length} ${categories.length === 1 ? 'product' : 'products'}`, { exact: true })).toBeVisible()
  })

  test('the search finds a product by part of its name in upper case', async ({ page }) => {
    const product = await findActiveProduct()
    const part = product.name.length > 4 ? product.name.slice(1, -1) : product.name

    await page.goto('/')
    await page.getByLabel('Search products').fill(part.toUpperCase())
    await page.getByRole('button', { name: 'Search' }).click()

    await expect(page).toHaveURL(/\/\?q=/)
    await expect(page.locator(`main a[href="/products/${product.id}"]`)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Clear filters' })).toBeVisible()
  })

  test('the search keeps the chosen category', async ({ page }) => {
    const product = await findActiveProduct()

    await page.goto(`/?category=${product.category}`)
    await page.getByLabel('Search products').fill(product.name)
    await page.getByRole('button', { name: 'Search' }).click()

    await expect(page).toHaveURL(new RegExp(`category=${product.category}`))
    await expect(page).toHaveURL(/q=/)
    await expect(categoryLinks(page).and(page.locator('[aria-current="page"]'))).toHaveText(
      CATEGORY_LABELS[product.category],
    )
  })

  // MongoDB would read it as a broken regular expression if we did not escape it
  test('a search for "(" shows the empty state, not an error', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Search products').fill('(')
    await page.getByRole('button', { name: 'Search' }).click()

    await expect(page.getByText('No products match your search.')).toBeVisible()
    await expect(productCards(page)).toHaveCount(0)

    await page.getByRole('link', { name: 'Show all products' }).click()
    await expect(page).toHaveURL('/')
    await expect(productCards(page).first()).toBeVisible()
  })

  test('an unknown category is ignored', async ({ page }) => {
    await page.goto('/?category=TOYS')

    await expect(categoryLinks(page).and(page.locator('[aria-current="page"]'))).toHaveText('All')
    await expect(productCards(page).first()).toBeVisible()
  })

  test('a draft product never appears', async ({ page }) => {
    const draft = await findDraftProduct()
    test.skip(!draft, 'The catalog has no draft product')

    const draftCard = page.locator(`main a[href="/products/${draft!.id}"]`)
    for (const url of ['/', `/?category=${draft!.category}`, `/?q=${encodeURIComponent(draft!.name)}`]) {
      await page.goto(url)
      await expect(page.getByRole('heading', { level: 1, name: 'Welcome to MiniCommerce' })).toBeVisible()
      await expect(page.getByRole('navigation', { name: 'Categories' })).toBeVisible()
      await expect(draftCard).toHaveCount(0)
    }
  })
})

test.describe('not-found page', () => {
  test('a missing page shows the custom 404 with a working home link', async ({ page }) => {
    await page.goto('/this-page-does-not-exist')

    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
    await expect(page).toHaveTitle('Page not found | MiniCommerce')

    await page.getByRole('link', { name: 'Back to home' }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome to MiniCommerce' })).toBeVisible()
  })

  // The page streams, so the HTTP status is 200: check what the user sees
  test('a malformed product id shows the custom 404', async ({ page }) => {
    await page.goto('/products/abc')

    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
    await expect(page).toHaveTitle('Page not found | MiniCommerce')
  })
})

test.describe('page titles', () => {
  test('home, product and cart have their own titles', async ({ page }) => {
    const product = await findActiveProduct()

    await page.goto('/')
    await expect(page).toHaveTitle('MiniCommerce')

    await page.goto(`/products/${product.id}`)
    await expect(page).toHaveTitle(`${product.name} | MiniCommerce`)

    await page.goto('/cart')
    await expect(page).toHaveTitle('Your cart | MiniCommerce')
  })
})
