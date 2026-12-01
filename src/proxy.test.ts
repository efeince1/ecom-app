/**
 * @jest-environment node
 */
import { NextRequest, NextResponse } from 'next/server'
import { proxy } from '@/proxy'
import { auth0 } from '@/lib/auth0'
import { fakeSession } from '../test/fake-session'

jest.mock('@/lib/auth0', () => ({
  auth0: { middleware: jest.fn(), getSession: jest.fn() },
}))

const middleware = jest.mocked(auth0.middleware)
const getSession = jest.mocked(auth0.getSession)

const ORIGIN = 'http://localhost:3000'
const requestTo = (path: string) => new NextRequest(new URL(path, ORIGIN))

/** Where a redirect response points to, or null if it is not a redirect */
function redirectTarget(response: Response) {
  const location = response.headers.get('location')
  return location ? new URL(location) : null
}

// What auth0.middleware returns for normal pages: "continue" (it may also refresh cookies)
let authResponse: NextResponse

beforeEach(() => {
  authResponse = NextResponse.next()
  middleware.mockResolvedValue(authResponse)
})

describe('proxy: public pages', () => {
  it.each(['/', '/products/507f1f77bcf86cd799439011', '/cart'])(
    'lets everyone see %s without checking the session',
    async (path) => {
      const request = requestTo(path)

      const response = await proxy(request)

      expect(middleware).toHaveBeenCalledWith(request) // Auth0 always runs first
      expect(getSession).not.toHaveBeenCalled()
      expect(response).toBe(authResponse)
    },
  )
})

describe('proxy: Auth0 routes', () => {
  it('hands /auth/* over to Auth0 untouched', async () => {
    const response = await proxy(requestTo('/auth/login'))

    expect(response).toBe(authResponse)
    expect(getSession).not.toHaveBeenCalled()
  })
})

describe('proxy: pages for logged-in users', () => {
  it('sends a logged-out visitor to the login page and remembers where they wanted to go', async () => {
    getSession.mockResolvedValue(null)

    const response = await proxy(requestTo('/profile'))
    const target = redirectTarget(response)

    expect(response.status).toBe(307)
    expect(target?.pathname).toBe('/auth/login')
    expect(target?.searchParams.get('returnTo')).toBe('/profile')
  })

  it('keeps the full path of nested pages in returnTo', async () => {
    getSession.mockResolvedValue(null)

    const response = await proxy(requestTo('/profile/addresses'))

    expect(redirectTarget(response)?.searchParams.get('returnTo')).toBe('/profile/addresses')
  })

  it('lets a logged-in customer in', async () => {
    getSession.mockResolvedValue(fakeSession(['customer']))
    const request = requestTo('/profile')

    const response = await proxy(request)

    expect(getSession).toHaveBeenCalledWith(request)
    expect(response).toBe(authResponse)
  })
})

describe('proxy: admin pages', () => {
  it('sends a logged-out visitor to the login page', async () => {
    getSession.mockResolvedValue(null)

    const response = await proxy(requestTo('/admin/products'))
    const target = redirectTarget(response)

    expect(target?.pathname).toBe('/auth/login')
    expect(target?.searchParams.get('returnTo')).toBe('/admin/products')
  })

  it('sends a logged-in customer to /unauthorized', async () => {
    getSession.mockResolvedValue(fakeSession(['customer']))

    const response = await proxy(requestTo('/admin'))

    expect(response.status).toBe(307)
    expect(redirectTarget(response)?.pathname).toBe('/unauthorized')
  })

  it('lets an admin in', async () => {
    getSession.mockResolvedValue(fakeSession(['admin']))

    const response = await proxy(requestTo('/admin/products/new'))

    expect(response).toBe(authResponse)
  })
})

describe('proxy: route matching', () => {
  it.each(['/profiles', '/administrator', '/admin-help'])(
    'does not treat %s as a protected page (whole path segments only)',
    async (path) => {
      const response = await proxy(requestTo(path))

      expect(getSession).not.toHaveBeenCalled()
      expect(response).toBe(authResponse)
    },
  )
})
