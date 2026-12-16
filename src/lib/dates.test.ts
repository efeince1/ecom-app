import { formatDate, formatDateTime, SHOP_TIME_ZONE } from '@/lib/dates'
import { formatOrderDate } from '@/lib/orders'

describe('shop dates', () => {
  it('uses the shop time zone, and the test runs in UTC like the server', () => {
    expect(SHOP_TIME_ZONE).toBe('Europe/Stockholm')
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('UTC')
  })

  // Stockholm is UTC+1 in March: 23:30 UTC is already the next day there
  it('shows 2026-03-10T23:30:00Z as 11 March 2026, wherever the server runs', () => {
    const lateEvening = new Date('2026-03-10T23:30:00Z')

    expect(formatOrderDate(lateEvening)).toBe('11 March 2026')
    expect(formatDate(lateEvening)).toBe('11 March 2026')
    expect(formatDateTime(lateEvening)).toBe('11 Mar 2026, 00:30')
  })

  // Summer time: Stockholm is UTC+2
  it('follows summer time', () => {
    expect(formatDateTime(new Date('2026-07-01T22:15:00Z'))).toBe('2 Jul 2026, 00:15')
  })
})
