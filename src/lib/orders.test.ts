/**
 * @jest-environment node
 */
import { OrderStatus } from '@prisma/client'
import {
  ORDER_STATUSES,
  ORDER_STATUS_BADGE_VARIANTS,
  ORDER_STATUS_DESCRIPTIONS,
  ORDER_STATUS_LABELS,
  canAdminChangeStatus,
  countItems,
  isOrderStatus,
  nextAdminStatus,
  shortOrderId,
} from '@/lib/orders'

describe('ORDER_STATUSES', () => {
  it('has exactly the values of the Prisma OrderStatus enum', () => {
    // Catches a status added to the schema but not to this list
    expect([...ORDER_STATUSES].sort()).toEqual(Object.values(OrderStatus).sort())
  })

  it.each(ORDER_STATUSES)('%s has a label, a description and a badge variant', (status) => {
    expect(ORDER_STATUS_LABELS[status]).toEqual(expect.stringMatching(/\S/))
    expect(ORDER_STATUS_DESCRIPTIONS[status]).toEqual(expect.stringMatching(/\S/))
    expect(ORDER_STATUS_BADGE_VARIANTS[status]).toBeDefined()
  })
})

describe('canAdminChangeStatus', () => {
  it.each([
    ['PAID', 'SHIPPED'],
    ['SHIPPED', 'DELIVERED'],
  ] as const)('allows %s → %s', (from, to) => {
    expect(canAdminChangeStatus(from, to)).toBe(true)
  })

  it.each<[OrderStatus, OrderStatus, string]>([
    ['PAID', 'DELIVERED', 'skips a step'],
    ['SHIPPED', 'PAID', 'goes backwards'],
    ['DELIVERED', 'SHIPPED', 'goes backwards'],
    ['PENDING', 'PAID', 'payment comes from Stripe'],
    ['PENDING', 'SHIPPED', 'not paid'],
    ['PAID', 'REFUNDED', 'refunds are made in Stripe'],
    ['PAID', 'CANCELLED', 'cancelling comes from Stripe'],
    ['CANCELLED', 'SHIPPED', 'order was cancelled'],
    ['REFUNDED', 'SHIPPED', 'order was refunded'],
    ['PAID', 'PAID', 'no change'],
  ])('refuses %s → %s (%s)', (from, to) => {
    expect(canAdminChangeStatus(from, to)).toBe(false)
  })
})

describe('nextAdminStatus', () => {
  it.each([
    ['PAID', 'SHIPPED'],
    ['SHIPPED', 'DELIVERED'],
  ] as const)('%s → %s', (from, next) => {
    expect(nextAdminStatus(from)).toBe(next)
  })

  it.each(['PENDING', 'DELIVERED', 'CANCELLED', 'REFUNDED'] as const)('returns null for %s', (from) => {
    expect(nextAdminStatus(from)).toBeNull()
  })
})

describe('isOrderStatus', () => {
  it('accepts a real status', () => {
    expect(isOrderStatus('PAID')).toBe(true)
  })

  it.each(['paid', 'SHIPPING', '', 'DELETED'])('rejects %p', (value) => {
    expect(isOrderStatus(value)).toBe(false)
  })
})

describe('countItems', () => {
  it('returns 0 for no items', () => {
    expect(countItems([])).toBe(0)
  })

  it('adds up the quantities', () => {
    expect(countItems([{ quantity: 2 }, { quantity: 1 }])).toBe(3)
  })
})

describe('shortOrderId', () => {
  it('shows the last 8 characters in upper case', () => {
    expect(shortOrderId('507f1f77bcf86cd73f9a12c0')).toBe('#3F9A12C0')
  })
})
