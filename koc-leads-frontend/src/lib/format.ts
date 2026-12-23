const IST = 'Asia/Kolkata'

const upperAmPm = (text: string) => text.replace(/\b(am|pm)\b/, (m) => m.toUpperCase())

/** 23 Dec 2026, 12:39 PM (always Indian time) */
export function dateTime(value: string | null): string {
  if (!value) return '–'
  return upperAmPm(
    new Date(value).toLocaleString('en-IN', {
      timeZone: IST,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }),
  )
}

/** 18 Jun 2027, for a plain date such as 2027-06-18 */
export function dateOnly(value: string | null): string {
  if (!value) return '–'
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** The Indian calendar day of a UTC time, as YYYY-MM-DD */
export const indianDay = (value: string) =>
  new Date(value).toLocaleDateString('en-CA', { timeZone: IST })

export const rupees = (value: number | null) =>
  value === null ? '–' : `₹${value.toLocaleString('en-IN')}`

export const orDash = (value: string | number | null) =>
  value === null || value === '' ? '–' : String(value)

export const sentenceCase = (value: string | null) =>
  value ? value[0].toUpperCase() + value.slice(1) : '–'
