/**
 * @jest-environment node
 */
import { catalog, catalogSlug } from './catalog-data'
import { productSchema } from '@/lib/validations/product'
import { CATEGORIES } from '@/lib/products'

// The same values the seed script sends to productSchema
const formValues = (item: (typeof catalog)[number]) => ({
  name: item.name,
  description: item.description,
  price: item.price,
  currency: 'EUR',
  category: item.category,
  stock: String(item.stock),
  isActive: true,
})

describe('seed catalog data', () => {
  it.each(catalog.map((item) => [item.name, item]))('%s passes productSchema', (_name, item) => {
    const result = productSchema.safeParse(formValues(item))

    expect(result.error?.issues).toBeUndefined()
  })

  it('uses every category', () => {
    const used = new Set(catalog.map((item) => item.category))

    expect([...used].sort()).toEqual([...CATEGORIES].sort())
  })

  it('has unique names and unique slugs', () => {
    const names = catalog.map((item) => item.name)
    const slugs = names.map(catalogSlug)

    expect(new Set(names).size).toBe(names.length)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('takes every image from images.unsplash.com over https', () => {
    for (const item of catalog) {
      const url = new URL(item.imageUrl)

      expect(`${url.protocol}//${url.host}`).toBe('https://images.unsplash.com')
    }
  })

  it('credits a photographer and the Unsplash photo page for every image', () => {
    for (const item of catalog) {
      expect(item.photographer.trim()).not.toBe('')
      expect(item.unsplashPageUrl).toMatch(/^https:\/\/unsplash\.com\/photos\/[\w-]+$/)
    }
  })

  it('keeps stock between 5 and 40', () => {
    for (const item of catalog) {
      expect(item.stock).toBeGreaterThanOrEqual(5)
      expect(item.stock).toBeLessThanOrEqual(40)
    }
  })
})

describe('catalogSlug', () => {
  it.each([
    ['Fjäll Merino Sweater', 'fjall-merino-sweater'],
    ['Mönster Wool Socks', 'monster-wool-socks'],
    ['Vandra Daypack 28 L', 'vandra-daypack-28-l'],
    ['  Glöd -- Candle Set ', 'glod-candle-set'],
  ])('%s → %s', (name, slug) => {
    expect(catalogSlug(name)).toBe(slug)
  })
})
