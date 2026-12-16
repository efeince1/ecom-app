import { ariaCurrent, isActiveLink } from '@/lib/nav'

describe('isActiveLink', () => {
  it.each([
    ['/', '/'],
    ['/cart', '/cart'],
    ['/admin', '/admin'],
    ['/admin/orders', '/admin'],
    ['/admin/orders/123', '/admin'],
    ['/admin/orders/123', '/admin/orders'],
    ['/orders/507f1f77bcf86cd799439011', '/orders'],
  ])('%s belongs to the link %s', (pathname, href) => {
    expect(isActiveLink(pathname, href)).toBe(true)
  })

  // Every path starts with "/": the home link would be active everywhere
  it.each(['/cart', '/admin', '/admin/orders/123', '/products/507f1f77bcf86cd799439011'])(
    'the home link is not active on %s',
    (pathname) => {
      expect(isActiveLink(pathname, '/')).toBe(false)
    },
  )

  it.each([
    ['/administrator', '/admin'], // a prefix of the name, not a sub page
    ['/orders', '/admin/orders'],
    ['/cart', '/orders'],
  ])('%s does not belong to the link %s', (pathname, href) => {
    expect(isActiveLink(pathname, href)).toBe(false)
  })

  it('an exact link ignores its sub pages', () => {
    expect(isActiveLink('/admin', '/admin', { exact: true })).toBe(true)
    expect(isActiveLink('/admin/orders/123', '/admin', { exact: true })).toBe(false)
  })
})

describe('ariaCurrent', () => {
  it('is "page" on the page itself', () => {
    expect(ariaCurrent('/admin', '/admin')).toBe('page')
    expect(ariaCurrent('/', '/')).toBe('page')
  })

  it('is "true" on a sub page of the section', () => {
    expect(ariaCurrent('/admin/orders/123', '/admin')).toBe('true')
    expect(ariaCurrent('/admin/orders/123', '/admin/orders')).toBe('true')
  })

  it('is not set elsewhere', () => {
    expect(ariaCurrent('/admin/orders/123', '/')).toBeUndefined()
    expect(ariaCurrent('/admin/orders/123', '/admin', { exact: true })).toBeUndefined()
    expect(ariaCurrent('/cart', '/admin')).toBeUndefined()
  })
})
