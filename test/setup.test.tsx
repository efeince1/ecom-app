// Checks that the test setup works before we write real tests.
import 'server-only' // must not throw (mapped to test/empty-module.ts)
import { render, screen } from '@testing-library/react'
import { isValidObjectId } from '@/lib/products'

describe('test setup', () => {
  it('resolves the @/ alias to src/', () => {
    expect(isValidObjectId('507f1f77bcf86cd799439011')).toBe(true)
  })

  it('renders React components in jsdom with jest-dom matchers', () => {
    render(<button type="button">Hello</button>)

    expect(screen.getByRole('button', { name: 'Hello' })).toBeInTheDocument()
  })

  it('can import modules that use server-only', () => {
    // Reaching this line means the import at the top did not throw
    expect(true).toBe(true)
  })
})
