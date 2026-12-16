/**
 * Every date in the shop is shown in the shop's own time zone, wherever the code runs:
 * Vercel renders in UTC, a browser in its own zone. Without it, an order paid at 00:30 in
 * Stockholm would show the day before.
 */
export const SHOP_TIME_ZONE = "Europe/Stockholm";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: SHOP_TIME_ZONE,
});

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: SHOP_TIME_ZONE,
});

/** "5 December 2026" */
export function formatDate(date: Date): string {
  return dateFormat.format(date);
}

/** "5 Dec 2026, 14:30" */
export function formatDateTime(date: Date): string {
  return dateTimeFormat.format(date);
}
