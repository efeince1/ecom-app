import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { updateOrderStatus } from '@/app/admin/orders/actions'
import { OrderStatusForm } from '@/components/admin/order-status-form'

jest.mock('@/app/admin/orders/actions', () => ({ updateOrderStatus: jest.fn() }))

const updateStatus = jest.mocked(updateOrderStatus)

const ORDER_ID = '507f1f77bcf86cd73f9a12c0'

describe('OrderStatusForm', () => {
  it.each([
    ['PAID', 'Mark as shipped'],
    ['SHIPPED', 'Mark as delivered'],
  ] as const)('%s: shows only "%s"', (status, label) => {
    render(<OrderStatusForm orderId={ORDER_ID} status={status} />)

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([label])
  })

  it.each(['PENDING', 'DELIVERED', 'CANCELLED', 'REFUNDED'] as const)('%s: shows no button', (status) => {
    render(<OrderStatusForm orderId={ORDER_ID} status={status} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('asks for confirmation, then sends the order id and the next status', async () => {
    const user = userEvent.setup()
    let finish: (result: { ok: boolean; message: string }) => void = () => {}
    updateStatus.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    render(<OrderStatusForm orderId={ORDER_ID} status="PAID" />)

    await user.click(screen.getByRole('button', { name: 'Mark as shipped' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('#3F9A12C0')
    expect(updateStatus).not.toHaveBeenCalled() // not before the confirmation

    await user.click(screen.getByRole('button', { name: 'Mark as shipped' })) // the one in the dialog
    expect(updateStatus).toHaveBeenCalledTimes(1)
    const formData = updateStatus.mock.calls[0][1]
    expect(Object.fromEntries(formData)).toEqual({ orderId: ORDER_ID, nextStatus: 'SHIPPED' })
    expect(await screen.findByRole('button', { name: 'Saving...' })).toBeDisabled()

    finish({ ok: true, message: 'Order marked as shipped.' })
    const message = await screen.findByText('Order marked as shipped.')
    expect(message).toHaveAttribute('aria-live', 'polite')
  })

  it('does nothing when the admin cancels', async () => {
    const user = userEvent.setup()
    render(<OrderStatusForm orderId={ORDER_ID} status="PAID" />)

    await user.click(screen.getByRole('button', { name: 'Mark as shipped' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(updateStatus).not.toHaveBeenCalled()
  })
})
