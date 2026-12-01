/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { withAuth } from '@/lib/with-auth'
import { auth0 } from '@/lib/auth0'
import { fakeSession } from '../../test/fake-session'

jest.mock('@/lib/auth0', () => ({
  auth0: { getSession: jest.fn() },
}))

const getSession = jest.mocked(auth0.getSession)

const request = () => new NextRequest('http://localhost:3000/api/stripe/checkout', { method: 'POST' })

describe('withAuth', () => {
  it('answers 401 and never calls the handler when nobody is logged in', async () => {
    getSession.mockResolvedValue(null)
    const handler = jest.fn(async () => Response.json({ ok: true }))

    const response = await withAuth(handler)(request())

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Please log in to continue.' })
    expect(handler).not.toHaveBeenCalled()
  })

  it('calls the handler with the request and the session, and returns its response', async () => {
    const session = fakeSession(['customer'])
    getSession.mockResolvedValue(session)
    const handlerResponse = Response.json({ ok: true })
    const handler = jest.fn(async () => handlerResponse)
    const req = request()

    const response = await withAuth(handler)(req)

    expect(handler).toHaveBeenCalledWith(req, session)
    expect(response).toBe(handlerResponse)
  })

  it('only checks login, not roles: a customer gets through', async () => {
    getSession.mockResolvedValue(fakeSession([]))
    const handler = jest.fn(async () => Response.json({ ok: true }))

    await withAuth(handler)(request())

    expect(handler).toHaveBeenCalledTimes(1)
  })
})
