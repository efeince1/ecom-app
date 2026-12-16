/**
 * @jest-environment node
 */
import {
  getStoreProduct,
  getStoreProducts,
  MAX_SEARCH_LENGTH,
  parseProductFilters,
  productsHref,
  storeProductWhere,
} from '@/lib/product-queries'
import { prisma } from '@/lib/prisma'

// No database in unit tests: only the calls to Prisma are checked
jest.mock('@/lib/prisma', () => ({
  prisma: {
    product: { findMany: jest.fn(), findFirst: jest.fn() },
  },
}))

const findProducts = jest.mocked(prisma.product.findMany)
const findProduct = jest.mocked(prisma.product.findFirst)

const NONE = { category: null, q: null }

describe('parseProductFilters', () => {
  it('shows everything without any parameters', () => {
    expect(parseProductFilters({})).toEqual(NONE)
  })

  it('reads a valid category and a search together', () => {
    expect(parseProductFilters({ category: 'HOME', q: 'lamp' })).toEqual({ category: 'HOME', q: 'lamp' })
  })

  // Prisma throws on a value that is not in the Category enum
  it.each(['TOYS', 'home', '', ' HOME', ['HOME', 'SPORTS']])('ignores category=%j', (category) => {
    expect(parseProductFilters({ category }).category).toBeNull()
  })

  it('trims q', () => {
    expect(parseProductFilters({ q: '  desk lamp  ' }).q).toBe('desk lamp')
  })

  it.each(['', '   ', ['lamp', 'chair']])('ignores q=%j', (q) => {
    expect(parseProductFilters({ q }).q).toBeNull()
  })

  it(`cuts q to ${MAX_SEARCH_LENGTH} characters`, () => {
    expect(parseProductFilters({ q: 'a'.repeat(500) }).q).toBe('a'.repeat(MAX_SEARCH_LENGTH))
  })

  it('trims again after cutting, so q never ends in a space', () => {
    const q = `${'a'.repeat(MAX_SEARCH_LENGTH - 1)} b`
    expect(parseProductFilters({ q }).q).toBe('a'.repeat(MAX_SEARCH_LENGTH - 1))
  })

  it('keeps regex characters as they are (they are escaped in the query, not here)', () => {
    expect(parseProductFilters({ q: '(.*)' }).q).toBe('(.*)')
  })
})

describe('productsHref', () => {
  it('is the plain home page without filters', () => {
    expect(productsHref(NONE)).toBe('/')
  })

  it('combines category and search, and encodes the search', () => {
    expect(productsHref({ category: 'HOME', q: 'desk & lamp' })).toBe('/?category=HOME&q=desk+%26+lamp')
  })

  it('reads back to the same filters', () => {
    const filters = { category: 'SPORTS' as const, q: 'yoga (pro)' }
    const params = Object.fromEntries(new URL(productsHref(filters), 'http://localhost').searchParams)
    expect(parseProductFilters(params)).toEqual(filters)
  })
})

describe('storeProductWhere', () => {
  it('only ever returns active products', () => {
    expect(storeProductWhere(NONE)).toEqual({ isActive: true })
  })

  it('filters by category', () => {
    expect(storeProductWhere({ category: 'CLOTHING', q: null })).toEqual({ isActive: true, category: 'CLOTHING' })
  })

  it('searches the name, case-insensitive', () => {
    expect(storeProductWhere({ category: null, q: 'Lamp' })).toEqual({
      isActive: true,
      name: { contains: 'Lamp', mode: 'insensitive' },
    })
  })

  // MongoDB reads "contains" as a regular expression: "(" would crash, "." would match anything
  it('escapes regex characters in the search', () => {
    expect(storeProductWhere({ category: null, q: 'a.b(c)*?[x]' }).name).toEqual({
      contains: 'a\\.b\\(c\\)\\*\\?\\[x\\]',
      mode: 'insensitive',
    })
  })

  it('keeps isActive when category and search are combined', () => {
    expect(storeProductWhere({ category: 'HOME', q: 'lamp' })).toEqual({
      isActive: true,
      category: 'HOME',
      name: { contains: 'lamp', mode: 'insensitive' },
    })
  })
})

describe('getStoreProducts', () => {
  it('asks Prisma for the filtered active products, newest first', async () => {
    findProducts.mockResolvedValue([])

    await getStoreProducts({ category: 'HOME', q: 'lamp' })

    expect(findProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { isActive: true, category: 'HOME', name: { contains: 'lamp', mode: 'insensitive' } },
        orderBy: { createdAt: 'desc' },
      }),
    )
  })
})

describe('getStoreProduct', () => {
  it('only finds an active product', async () => {
    findProduct.mockResolvedValue(null)

    await getStoreProduct('507f1f77bcf86cd799439011')

    expect(findProduct).toHaveBeenCalledWith({ where: { id: '507f1f77bcf86cd799439011', isActive: true } })
  })

  it('returns null for a malformed id without asking the database', async () => {
    await expect(getStoreProduct('abc')).resolves.toBeNull()
    expect(findProduct).not.toHaveBeenCalled()
  })
})
