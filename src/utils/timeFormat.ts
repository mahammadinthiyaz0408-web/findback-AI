/**
 * Formats a Date into `YYYY-MM-DDTHH:mm` in the user's local timezone
 * for `<input type="datetime-local">`.
 */
export function getLocalDatetimeInputValue(date = new Date()): string {
  const tzOffsetMs = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 16)
}

/**
 * Normalizes a local datetime input string or date-like string to valid UTC ISO-8601
 * so server spatiotemporal calculations remain timezone-accurate.
 */
export function toIsoTimestamp(value: string): string {
  const parsed = Date.parse(value)
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString()
  }
  return new Date().toISOString()
}

export function formatDisplayDateTime(iso: string): string {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return iso
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}
