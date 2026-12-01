import { z } from 'zod'
import { productSchema, readProductForm } from '@/lib/validations/product'
import { centsToInput } from '@/lib/products'

// What the admin form sends when everything is filled in correctly
const validForm = {
  name: 'Desk Lamp',
  description: 'A warm LED desk lamp with three brightness levels.',
  price: '19.99',
  currency: 'EUR',
  category: 'HOME',
  stock: '5',
  isActive: true,
}

/** The field errors Zod reports for the given form (empty object when valid) */
function errorsFor(form: Record<string, unknown>) {
  const result = productSchema.safeParse(form)
  return result.success ? {} : z.flattenError(result.error).fieldErrors
}

describe('productSchema', () => {
  it('turns a valid form into the values we store', () => {
    expect(productSchema.parse(validForm)).toEqual({
      name: 'Desk Lamp',
      description: 'A warm LED desk lamp with three brightness levels.',
      price: 1999, // cents, as a number
      currency: 'EUR',
      category: 'HOME',
      stock: 5, // number, not "5"
      isActive: true,
    })
  })

  it('reports every invalid field at once, so the form can show all errors', () => {
    const errors = errorsFor({
      name: '',
      description: '',
      price: '',
      currency: '',
      category: '',
      stock: '',
      isActive: true,
    })

    expect(Object.keys(errors).sort()).toEqual(
      ['category', 'currency', 'description', 'name', 'price', 'stock'],
    )
  })

  describe('price', () => {
    it.each([
      ['19.99', 1999],
      ['19,99', 1999], // Turkish/European decimal comma
      ['19.9', 1990],
      ['19', 1900],
      [' 5.00 ', 500], // spaces are trimmed
      ['0.01', 1],
      ['0.29', 29], // 0.29 * 100 = 28.999… → needs Math.round
      ['1.15', 115], // 1.15 * 100 = 114.999… → needs Math.round
      ['1000000', 100000000],
    ])('converts "%s" to %i cents', (price, cents) => {
      expect(productSchema.parse({ ...validForm, price }).price).toBe(cents)
    })

    it.each(['', 'abc', '19.999', '-5', '1e3', '19.', '.99', '1,000.00', '€19', '19 99'])(
      'rejects "%s" as an invalid price',
      (price) => {
        expect(errorsFor({ ...validForm, price }).price).toContain('Enter a valid price, e.g. 19.99')
      },
    )

    it.each(['0', '0.00', '0,0'])('rejects a zero price "%s"', (price) => {
      expect(errorsFor({ ...validForm, price }).price).toContain('Price must be greater than 0')
    })

    // The edit page fills the input with centsToInput(cents); saving without
    // changes must give back exactly the same cents.
    it.each([1, 29, 115, 1999, 100000])('round-trips %i cents through the edit form', (cents) => {
      const price = centsToInput(cents)

      expect(productSchema.parse({ ...validForm, price }).price).toBe(cents)
    })
  })

  describe('stock', () => {
    it.each([
      ['0', 0],
      ['15', 15],
      [' 7 ', 7],
    ])('accepts "%s" as %i', (stock, expected) => {
      expect(productSchema.parse({ ...validForm, stock }).stock).toBe(expected)
    })

    it.each(['-1', '1.5', 'abc', ''])('rejects "%s"', (stock) => {
      expect(errorsFor({ ...validForm, stock }).stock).toContain('Stock must be a whole number (0 or more)')
    })
  })

  describe('name and description', () => {
    it('trims the name', () => {
      expect(productSchema.parse({ ...validForm, name: '  Desk Lamp  ' }).name).toBe('Desk Lamp')
    })

    it('counts the length after trimming', () => {
      expect(errorsFor({ ...validForm, name: '  A  ' }).name).toContain('Name must be at least 2 characters')
    })

    it('rejects a name longer than 100 characters', () => {
      expect(errorsFor({ ...validForm, name: 'a'.repeat(101) }).name).toContain(
        'Name must be at most 100 characters',
      )
    })

    it('rejects a description shorter than 10 characters', () => {
      expect(errorsFor({ ...validForm, description: 'Too short' }).description).toContain(
        'Description must be at least 10 characters',
      )
    })
  })

  describe('currency and category', () => {
    it.each([
      ['currency', 'USD', 'Please choose a currency'],
      ['currency', 'eur', 'Please choose a currency'], // enum values are case-sensitive
      ['category', 'FOOD', 'Please choose a category'],
    ] as const)('rejects %s "%s"', (field, value, message) => {
      expect(errorsFor({ ...validForm, [field]: value })[field]).toContain(message)
    })
  })
})

describe('readProductForm', () => {
  function formData(fields: Record<string, string>) {
    const data = new FormData()
    for (const [key, value] of Object.entries(fields)) data.append(key, value)
    return data
  }

  it('reads every product field as text', () => {
    const data = formData({
      name: 'Desk Lamp',
      description: 'A warm LED desk lamp.',
      price: '19.99',
      currency: 'EUR',
      category: 'HOME',
      stock: '5',
      isActive: 'on', // a checked checkbox sends "on"
    })

    expect(readProductForm(data)).toEqual({
      name: 'Desk Lamp',
      description: 'A warm LED desk lamp.',
      price: '19.99',
      currency: 'EUR',
      category: 'HOME',
      stock: '5',
      isActive: true,
    })
  })

  it('uses empty values for missing fields (an unchecked checkbox sends nothing)', () => {
    expect(readProductForm(new FormData())).toEqual({
      name: '',
      description: '',
      price: '',
      currency: '',
      category: '',
      stock: '',
      isActive: false,
    })
  })

  it.each(['true', '1', 'off'])('treats isActive "%s" as not checked (only "on" counts)', (value) => {
    expect(readProductForm(formData({ isActive: value })).isActive).toBe(false)
  })

  it('ignores fields that are not part of the product form', () => {
    const data = formData({ name: 'Desk Lamp', stripePriceId: 'price_hacked', priceCents: '1' })

    expect(readProductForm(data)).not.toHaveProperty('stripePriceId')
    expect(readProductForm(data)).not.toHaveProperty('priceCents')
  })
})
