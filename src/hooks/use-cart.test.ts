import { act, renderHook } from '@testing-library/react'
import { STORAGE_KEY, useCart, type AddToCartResult } from '@/hooks/use-cart'

// Products as the "Add to cart" button passes them in
const lamp = { productId: 'lamp', currency: 'EUR' as const, stock: 3 }
const chair = { productId: 'chair', currency: 'EUR' as const, stock: 10 }
const mug = { productId: 'mug', currency: 'GBP' as const, stock: 5 }

const storedCart = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')
const saveCart = (value: unknown) =>
  window.localStorage.setItem(STORAGE_KEY, typeof value === 'string' ? value : JSON.stringify(value))

type Cart = { current: ReturnType<typeof useCart> }

/** Calls addItem inside act() and returns its result */
function add(cart: Cart, product: typeof lamp | typeof mug, quantity: number): AddToCartResult {
  let outcome: AddToCartResult | undefined
  act(() => {
    outcome = cart.current.addItem(product, quantity)
  })
  return outcome!
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  // Undo jest.spyOn() replacements (used in the storage error test)
  jest.restoreAllMocks()
})

describe('useCart: initial state', () => {
  it('starts with an empty cart and is ready on the client', () => {
    const { result } = renderHook(() => useCart())

    expect(result.current.items).toEqual([])
    expect(result.current.totalQuantity).toBe(0)
    expect(result.current.isReady).toBe(true)
  })

  it('reads the cart saved in localStorage', () => {
    saveCart([{ productId: 'lamp', quantity: 2, currency: 'EUR' }])

    const { result } = renderHook(() => useCart())

    expect(result.current.items).toEqual([{ productId: 'lamp', quantity: 2, currency: 'EUR' }])
    expect(result.current.totalQuantity).toBe(2)
  })
})

describe('useCart: addItem', () => {
  it('adds a new product and saves the cart', () => {
    const { result } = renderHook(() => useCart())

    expect(add(result, lamp, 1)).toEqual({ ok: true })

    expect(result.current.items).toEqual([{ productId: 'lamp', quantity: 1, currency: 'EUR' }])
    expect(storedCart()).toEqual([{ productId: 'lamp', quantity: 1, currency: 'EUR' }])
  })

  it('merges quantities when the same product is added again', () => {
    const { result } = renderHook(() => useCart())

    add(result, chair, 2)
    add(result, chair, 3)

    expect(result.current.items).toEqual([{ productId: 'chair', quantity: 5, currency: 'EUR' }])
  })

  it('allows adding exactly the available stock', () => {
    const { result } = renderHook(() => useCart())

    expect(add(result, lamp, 3)).toEqual({ ok: true })
  })

  it('rejects more than the stock for a new product', () => {
    const { result } = renderHook(() => useCart())

    expect(add(result, lamp, 4)).toEqual({ ok: false, message: 'Only 3 in stock.' })
    expect(result.current.items).toEqual([])
  })

  it('counts what is already in the cart against the stock', () => {
    const { result } = renderHook(() => useCart())
    add(result, lamp, 2)

    expect(add(result, lamp, 2)).toEqual({
      ok: false,
      message: 'You already have 2 in your cart. Only 3 in stock.',
    })
    expect(result.current.items[0].quantity).toBe(2) // unchanged
  })

  it('rejects a product in another currency', () => {
    const { result } = renderHook(() => useCart())
    add(result, lamp, 1)

    const outcome = add(result, mug, 1)

    expect(outcome.ok).toBe(false)
    expect(!outcome.ok && outcome.message).toContain('EUR')
    expect(result.current.items).toHaveLength(1)
  })

  it('keeps several products in the same currency and sums their quantities', () => {
    const { result } = renderHook(() => useCart())

    add(result, lamp, 1)
    add(result, chair, 4)

    expect(result.current.items.map((item) => item.productId)).toEqual(['lamp', 'chair'])
    expect(result.current.totalQuantity).toBe(5)
  })
})

describe('useCart: updating the cart', () => {
  it('changes the quantity of a product', () => {
    saveCart([{ productId: 'lamp', quantity: 1, currency: 'EUR' }])
    const { result } = renderHook(() => useCart())

    act(() => result.current.updateQuantity('lamp', 3))

    expect(result.current.items).toEqual([{ productId: 'lamp', quantity: 3, currency: 'EUR' }])
  })

  it.each([0, -1])('removes the product when the quantity becomes %i', (quantity) => {
    saveCart([{ productId: 'lamp', quantity: 1, currency: 'EUR' }])
    const { result } = renderHook(() => useCart())

    act(() => result.current.updateQuantity('lamp', quantity))

    expect(result.current.items).toEqual([])
  })

  it('removes only the given product', () => {
    saveCart([
      { productId: 'lamp', quantity: 1, currency: 'EUR' },
      { productId: 'chair', quantity: 2, currency: 'EUR' },
    ])
    const { result } = renderHook(() => useCart())

    act(() => result.current.removeItem('lamp'))

    expect(result.current.items).toEqual([{ productId: 'chair', quantity: 2, currency: 'EUR' }])
  })

  it('empties the cart', () => {
    saveCart([{ productId: 'lamp', quantity: 1, currency: 'EUR' }])
    const { result } = renderHook(() => useCart())

    act(() => result.current.clearCart())

    expect(result.current.items).toEqual([])
    expect(storedCart()).toEqual([])
  })
})

describe('useCart: data in localStorage is not trusted', () => {
  it('starts empty when the saved cart is not valid JSON', () => {
    saveCart('{broken json')

    const { result } = renderHook(() => useCart())

    expect(result.current.items).toEqual([])
  })

  it('starts empty when the saved cart is not a list', () => {
    saveCart({ productId: 'lamp', quantity: 1, currency: 'EUR' })

    const { result } = renderHook(() => useCart())

    expect(result.current.items).toEqual([])
  })

  it('drops lines that were tampered with and keeps the valid ones', () => {
    const valid = { productId: 'lamp', quantity: 1, currency: 'EUR' }
    saveCart([
      valid,
      { productId: 'a', quantity: 0, currency: 'EUR' }, // zero
      { productId: 'b', quantity: -2, currency: 'EUR' }, // negative
      { productId: 'c', quantity: 1.5, currency: 'EUR' }, // not a whole number
      { productId: 'd', quantity: '2', currency: 'EUR' }, // string
      { quantity: 1, currency: 'EUR' }, // no product id
      { productId: 'e', quantity: 1, currency: 'USD' }, // unsupported currency
      null,
      'text',
    ])

    const { result } = renderHook(() => useCart())

    expect(result.current.items).toEqual([valid])
  })
})

describe('useCart: staying in sync', () => {
  it('updates every component that uses the cart (e.g. the navbar badge)', () => {
    const navbar = renderHook(() => useCart())
    const productPage = renderHook(() => useCart())

    add(productPage.result, lamp, 2)

    expect(navbar.result.current.totalQuantity).toBe(2)
  })

  it('picks up changes made in another browser tab', () => {
    const { result } = renderHook(() => useCart())

    act(() => {
      // Another tab writes to localStorage, then the browser fires a "storage" event here
      saveCart([{ productId: 'chair', quantity: 4, currency: 'EUR' }])
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
    })

    expect(result.current.totalQuantity).toBe(4)
  })
})

describe('useCart: storage errors', () => {
  it('does not crash when localStorage refuses to save (full or blocked)', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    const { result } = renderHook(() => useCart())

    expect(() => add(result, lamp, 1)).not.toThrow()
    expect(result.current.items).toEqual([]) // nothing could be saved
  })
})
