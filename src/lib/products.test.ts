import { centsToInput, formatPrice, isValidObjectId } from '@/lib/products'

describe('formatPrice', () => {
  it.each([
    [1999, 'EUR', '€19.99'],
    [100, 'GBP', '£1.00'],
    [0, 'EUR', '€0.00'],
    [5, 'EUR', '€0.05'],
    [123456, 'GBP', '£1,234.56'],
  ] as const)('formats %i %s as %s', (cents, currency, expected) => {
    expect(formatPrice(cents, currency)).toBe(expected)
  })

  it('formats Turkish lira with a non-breaking space after the code', () => {
    // en-GB writes "TRY 1.00": a non-breaking space, not a normal one
    expect(formatPrice(100, 'TRY')).toBe('TRY 1.00')
    expect(formatPrice(100, 'TRY')).not.toBe('TRY 1.00')
  })
})

describe('centsToInput', () => {
  it.each([
    [1999, '19.99'],
    [1990, '19.90'], // always two decimals
    [5, '0.05'],
    [100, '1.00'],
    [0, '0.00'],
  ])('turns %i cents into "%s"', (cents, expected) => {
    expect(centsToInput(cents)).toBe(expected)
  })
})

describe('isValidObjectId', () => {
  it.each(['507f1f77bcf86cd799439011', '507F1F77BCF86CD799439011'])('accepts %s', (id) => {
    expect(isValidObjectId(id)).toBe(true)
  })

  it.each([
    ['too short (23 chars)', '507f1f77bcf86cd79943901'],
    ['too long (25 chars)', '507f1f77bcf86cd7994390111'],
    ['a non-hex character', '507f1f77bcf86cd79943901g'],
    ['surrounding spaces', ' 507f1f77bcf86cd799439011 '],
    ['an empty string', ''],
    ['a path', '../admin'],
  ])('rejects %s', (_label, id) => {
    expect(isValidObjectId(id)).toBe(false)
  })
})
