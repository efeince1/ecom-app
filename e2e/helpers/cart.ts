import type { Page } from '@playwright/test'

// Must match STORAGE_KEY in src/hooks/use-cart.ts
export const CART_STORAGE_KEY = 'minicommerce-cart'

type Currency = 'EUR' | 'GBP' | 'TRY'

/** A cart line as the app keeps it in localStorage */
export type CartLine = { productId: string; quantity: number; currency: Currency }

/** A product as GET /api/products returns it */
export type FakeCartProduct = {
  id: string
  name: string
  priceCents: number
  currency: Currency
  stock: number
  imageUrl: string | null
}

export const LAMP: FakeCartProduct = {
  id: '507f1f77bcf86cd799439011',
  name: 'E2E Desk Lamp',
  priceCents: 1999,
  currency: 'EUR',
  stock: 5,
  imageUrl: null, // no image: nothing to load from Vercel Blob
}

export const MUG: FakeCartProduct = {
  id: '507f1f77bcf86cd799439012',
  name: 'E2E Coffee Mug',
  priceCents: 1250,
  currency: 'EUR',
  stock: 10,
  imageUrl: null,
}

/** Puts items in the cart before the app's own scripts run */
export async function seedCart(page: Page, items: CartLine[]) {
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, value),
    { key: CART_STORAGE_KEY, value: JSON.stringify(items) },
  )
}

/** Answers GET /api/products?ids=... with fake products, so the cart page does not depend on the database */
export async function mockCartProducts(page: Page, products: FakeCartProduct[]) {
  await page.route(/\/api\/products\?/, (route) => route.fulfill({ json: { products } }))
}
