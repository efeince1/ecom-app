import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QuantityInput } from '@/components/cart/quantity-input'

function renderInput(props: { value: number; max: number; min?: number }) {
  const onChange = jest.fn()
  render(<QuantityInput label="Quantity" onChange={onChange} {...props} />)

  return {
    onChange,
    decrease: screen.getByRole('button', { name: 'Decrease quantity' }),
    increase: screen.getByRole('button', { name: 'Increase quantity' }),
  }
}

describe('QuantityInput', () => {
  it('shows the value inside a labelled group', () => {
    renderInput({ value: 2, max: 5 })

    expect(screen.getByRole('group', { name: 'Quantity' })).toHaveTextContent('2')
  })

  it('asks for value + 1 when "+" is clicked', async () => {
    const user = userEvent.setup()
    const { increase, onChange } = renderInput({ value: 2, max: 5 })

    await user.click(increase)

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it('asks for value - 1 when "−" is clicked', async () => {
    const user = userEvent.setup()
    const { decrease, onChange } = renderInput({ value: 2, max: 5 })

    await user.click(decrease)

    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('cannot go below the minimum (1 by default)', async () => {
    const user = userEvent.setup()
    const { decrease, onChange } = renderInput({ value: 1, max: 5 })

    expect(decrease).toBeDisabled()
    await user.click(decrease)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('cannot go above the maximum (the stock)', async () => {
    const user = userEvent.setup()
    const { increase, onChange } = renderInput({ value: 5, max: 5 })

    expect(increase).toBeDisabled()
    await user.click(increase)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('respects a custom minimum', () => {
    const { decrease } = renderInput({ value: 0, max: 5, min: 0 })

    expect(decrease).toBeDisabled()
  })

  it('disables both buttons when nothing more can be added', () => {
    const { decrease, increase } = renderInput({ value: 1, max: 0 })

    expect(decrease).toBeDisabled()
    expect(increase).toBeDisabled()
  })
})
