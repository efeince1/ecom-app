import { formatCountry } from '@/lib/countries'

describe('formatCountry', () => {
  it.each([
    ['TR', 'Türkiye'],
    ['DE', 'Germany'],
    ['de', 'Germany'],
  ])('shows %s as %s', (code, name) => {
    expect(formatCountry(code)).toBe(name)
  })

  // Unknown codes and free text come back as they are, never as an error or "Unknown Region"
  it.each(['XX', 'ZZ', 'Germany', '', 'D3'])('keeps %j unchanged', (code) => {
    expect(formatCountry(code)).toBe(code)
  })
})
