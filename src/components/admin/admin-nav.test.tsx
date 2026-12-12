import { render, screen } from '@testing-library/react'
import { usePathname } from 'next/navigation'
import { AdminNav } from '@/components/admin/admin-nav'

jest.mock('next/navigation', () => ({ usePathname: jest.fn() }))

describe('AdminNav', () => {
  it('links to every admin section', () => {
    jest.mocked(usePathname).mockReturnValue('/admin')
    render(<AdminNav />)

    const links = screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])
    expect(links).toEqual([
      ['Dashboard', '/admin'],
      ['Orders', '/admin/orders'],
      ['Users', '/admin/users'],
      ['Products', '/admin/products'],
    ])
  })

  it.each([
    ['/admin', 'Dashboard', 'page'],
    ['/admin/users', 'Users', 'page'],
    ['/admin/orders/507f1f77bcf86cd73f9a12c0', 'Orders', 'true'],
  ])('on %s only "%s" is current', (pathname, label, value) => {
    jest.mocked(usePathname).mockReturnValue(pathname)
    render(<AdminNav />)

    const current = screen.getAllByRole('link').filter((link) => link.hasAttribute('aria-current'))
    expect(current.map((link) => link.textContent)).toEqual([label])
    expect(current[0]).toHaveAttribute('aria-current', value)
  })
})
