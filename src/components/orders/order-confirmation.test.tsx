import { act, render, screen } from '@testing-library/react'
import { OrderConfirmation } from '@/components/orders/order-confirmation'

// jsdom has no fetch: this mock stands in for GET /api/orders/by-session
const fetchMock = jest.fn()
const originalFetch = global.fetch

const SESSION_ID = 'cs_test_123'
const paidOrder = { id: '507f1f77bcf86cd73f9a12c0', status: 'PAID' as const }
const pendingOrder = { ...paidOrder, status: 'PENDING' as const }

/** What fetch resolves to: only the parts of a Response that the component reads */
const answer = (order: typeof paidOrder | null, status = 200) => ({
  ok: status === 200,
  status,
  json: async () => ({ order }),
})

const PREPARING = /we're preparing your order/i
const TOO_LONG = 'This is taking longer than usual. Your order will appear in My orders shortly.'

const renderConfirmation = (initialOrder: typeof paidOrder | typeof pendingOrder | null) =>
  render(<OrderConfirmation stripeSessionId={SESSION_ID} initialOrder={initialOrder} />)

/** Moves the fake clock and lets the fetch promise and the state update finish */
const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms))

beforeEach(() => {
  jest.useFakeTimers()
  fetchMock.mockReset() // also drops answers queued with mockResolvedValueOnce
  fetchMock.mockResolvedValue(answer(null))
  global.fetch = fetchMock
})

afterEach(() => {
  jest.useRealTimers()
  global.fetch = originalFetch
})

describe('OrderConfirmation: the order is already there', () => {
  it('confirms at once and never asks again', async () => {
    renderConfirmation(paidOrder)

    expect(screen.getByText('Order confirmed #3F9A12C0')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View order' })).toHaveAttribute(
      'href',
      '/orders/507f1f77bcf86cd73f9a12c0',
    )
    expect(screen.getByRole('link', { name: 'My orders' })).toHaveAttribute('href', '/orders')

    await wait(60_000)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('says the payment is being processed for a PENDING order', () => {
    renderConfirmation(pendingOrder)

    expect(
      screen.getByText('Your payment is being processed. We will email you when it is confirmed.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View order' })).toHaveAttribute(
      'href',
      '/orders/507f1f77bcf86cd73f9a12c0',
    )
    expect(screen.queryByText(/order confirmed/i)).not.toBeInTheDocument()
  })
})

describe('OrderConfirmation: waiting for the webhook', () => {
  it('shows "preparing", then confirms in the same live region once the order exists', async () => {
    fetchMock
      .mockResolvedValueOnce(answer(null))
      .mockResolvedValueOnce(answer(null))
      .mockResolvedValueOnce(answer(paidOrder))
    renderConfirmation(null)
    const liveRegion = screen.getByText(PREPARING).closest('[aria-live="polite"]')
    expect(liveRegion).not.toBeNull()

    await wait(4000) // two tries, no order yet
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock).toHaveBeenLastCalledWith(`/api/orders/by-session?session_id=${SESSION_ID}`, {
      cache: 'no-store',
    })
    expect(screen.getByText(PREPARING)).toBeInTheDocument()

    await wait(2000)
    expect(liveRegion).toContainElement(screen.getByText('Order confirmed #3F9A12C0'))
    expect(screen.queryByText(PREPARING)).not.toBeInTheDocument()

    await wait(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(3) // found: no more calls
  })

  it('gives up after exactly 15 calls', async () => {
    renderConfirmation(null)

    await wait(28_000)
    expect(fetchMock).toHaveBeenCalledTimes(14)
    expect(screen.getByText(PREPARING)).toBeInTheDocument()

    await wait(2000)
    expect(screen.getByText(TOO_LONG)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'My orders' })).toHaveAttribute('href', '/orders')

    await wait(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(15)
  })

  it.each([
    ['the network fails', () => Promise.reject(new Error('network'))],
    ['the API answers 500', () => Promise.resolve(answer(paidOrder, 500))], // the body must be ignored
    ['the API answers 401', () => Promise.resolve(answer(null, 401))],
  ])('keeps trying when %s once', async (_label, firstCall) => {
    fetchMock.mockImplementationOnce(firstCall).mockResolvedValueOnce(answer(paidOrder))
    renderConfirmation(null)

    await wait(2000)
    expect(screen.getByText(PREPARING)).toBeInTheDocument()

    await wait(2000)
    expect(screen.getByText('Order confirmed #3F9A12C0')).toBeInTheDocument()
  })
})

describe('OrderConfirmation: leaving the page', () => {
  it('makes no more calls after unmount', async () => {
    const { unmount } = renderConfirmation(null)
    await wait(2000)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    unmount()
    await wait(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not start again when a call is still running at unmount', async () => {
    let finishCall: (response: ReturnType<typeof answer>) => void = () => {}
    fetchMock.mockReturnValueOnce(new Promise((resolve) => (finishCall = resolve)))
    const { unmount } = renderConfirmation(null)
    await wait(2000)

    unmount()
    finishCall(answer(null))
    await wait(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
