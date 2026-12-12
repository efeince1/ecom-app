/**
 * @jest-environment node
 */
import { revalidatePath } from 'next/cache'
import { updateOrderStatus } from '@/app/admin/orders/actions'
import { auth0 } from '@/lib/auth0'
import { prisma } from '@/lib/prisma'
import { fakeSession } from '../../../../test/fake-session'

jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }))
jest.mock('@/lib/auth0', () => ({
  auth0: { getSession: jest.fn() },
}))
jest.mock('@/lib/prisma', () => ({
  prisma: { order: { findUnique: jest.fn(), updateMany: jest.fn() } },
}))

const getSession = jest.mocked(auth0.getSession)
const findOrder = jest.mocked(prisma.order.findUnique)
const updateOrders = jest.mocked(prisma.order.updateMany)

const ORDER_ID = '507f1f77bcf86cd73f9a12c0'
const CHANGED = { ok: false, message: 'This order was changed in the meantime. Refresh the page.' }
const NOT_ALLOWED = { ok: false, message: 'This status change is not allowed.' }

const orderInDatabase = (status: string) => findOrder.mockResolvedValue({ status } as never)

/** Calls the action like the form does; `fields` can hold anything a visitor could send */
function submit(fields: Record<string, string>) {
  const formData = new FormData()
  for (const [name, value] of Object.entries(fields)) formData.set(name, value)
  return updateOrderStatus({ ok: false, message: '' }, formData)
}

beforeEach(() => {
  getSession.mockResolvedValue(fakeSession(['admin']))
  updateOrders.mockResolvedValue({ count: 1 })
})

afterEach(() => {
  jest.restoreAllMocks() // undo the console.error spy
})

describe('updateOrderStatus: who may call it', () => {
  it.each([
    ['a visitor', null],
    ['a customer', fakeSession(['customer'])],
  ])('refuses %s without touching the database', async (_label, session) => {
    getSession.mockResolvedValue(session)
    orderInDatabase('PAID')

    const result = await submit({ orderId: ORDER_ID, nextStatus: 'SHIPPED' })

    expect(result).toEqual({ ok: false, message: 'You are not allowed to do this.' })
    expect(findOrder).not.toHaveBeenCalled()
    expect(updateOrders).not.toHaveBeenCalled()
  })
})

describe('updateOrderStatus: input', () => {
  it.each([
    ['a malformed order id', { orderId: 'abc', nextStatus: 'SHIPPED' }],
    ['an unknown status', { orderId: ORDER_ID, nextStatus: 'HACKED' }],
    ['a missing status', { orderId: ORDER_ID }],
    ['an empty form', {}],
  ])('refuses %s without touching the database', async (_label, fields: Record<string, string>) => {
    await expect(submit(fields)).resolves.toEqual({ ok: false, message: 'Invalid request.' })
    expect(findOrder).not.toHaveBeenCalled()
  })

  it('answers "not found" for an order that does not exist', async () => {
    findOrder.mockResolvedValue(null)

    await expect(submit({ orderId: ORDER_ID, nextStatus: 'SHIPPED' })).resolves.toEqual({
      ok: false,
      message: 'Order not found.',
    })
    expect(updateOrders).not.toHaveBeenCalled()
  })
})

describe('updateOrderStatus: allowed changes', () => {
  it.each([
    ['PAID', 'DELIVERED'], // skips a step
    ['REFUNDED', 'SHIPPED'], // terminal status
    ['PENDING', 'SHIPPED'], // not paid
    ['PAID', 'REFUNDED'], // refunds are made in Stripe
  ])('refuses %s → %s', async (current, nextStatus) => {
    orderInDatabase(current)

    await expect(submit({ orderId: ORDER_ID, nextStatus })).resolves.toEqual(NOT_ALLOWED)
    expect(updateOrders).not.toHaveBeenCalled()
  })

  it.each([
    ['PAID', 'SHIPPED', 'Order marked as shipped.'],
    ['SHIPPED', 'DELIVERED', 'Order marked as delivered.'],
  ])('%s → %s, only if the status is still the same', async (current, nextStatus, message) => {
    orderInDatabase(current)

    await expect(submit({ orderId: ORDER_ID, nextStatus })).resolves.toEqual({ ok: true, message })
    expect(updateOrders).toHaveBeenCalledWith({
      where: { id: ORDER_ID, status: current },
      data: { status: nextStatus },
    })
  })

  it('refreshes the admin and the customer pages of the order', async () => {
    orderInDatabase('PAID')

    await submit({ orderId: ORDER_ID, nextStatus: 'SHIPPED' })

    expect(jest.mocked(revalidatePath).mock.calls.flat()).toEqual([
      '/admin/orders',
      `/admin/orders/${ORDER_ID}`,
      '/orders',
      `/orders/${ORDER_ID}`,
    ])
  })
})

describe('updateOrderStatus: someone else was faster', () => {
  it('reports a conflict when the status changed between the check and the update (count 0)', async () => {
    orderInDatabase('PAID')
    // Like the real database: nothing matches once a refund webhook changed the status.
    // Without the status in `where`, the refund would be overwritten.
    updateOrders.mockImplementation((({ where }: { where: { status?: string } }) =>
      Promise.resolve({ count: where.status === 'PAID' ? 0 : 1 })) as never)

    await expect(submit({ orderId: ORDER_ID, nextStatus: 'SHIPPED' })).resolves.toEqual(CHANGED)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('reports a conflict when the order already has the new status (second tab)', async () => {
    orderInDatabase('SHIPPED')

    await expect(submit({ orderId: ORDER_ID, nextStatus: 'SHIPPED' })).resolves.toEqual(CHANGED)
    expect(updateOrders).not.toHaveBeenCalled()
  })
})

it('shows a friendly message when the database fails', async () => {
  findOrder.mockRejectedValue(new Error('database is down'))
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})

  await expect(submit({ orderId: ORDER_ID, nextStatus: 'SHIPPED' })).resolves.toEqual({
    ok: false,
    message: 'Could not update the order. Please try again.',
  })
  expect(consoleError).toHaveBeenCalled()
})
