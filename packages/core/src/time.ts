/** Calendar days as local YYYY-MM-DD strings. Arithmetic runs in UTC, so clock changes cannot shorten a day. */
export type Day = string

const DAY_MS = 86_400_000
const two = (n: number) => String(n).padStart(2, '0')
const toDay = (ms: number): Day => new Date(ms).toISOString().slice(0, 10)

/** The day a moment belongs to. Hours before `dayStart` belong to the day before. */
export function dayOf(moment: Date, dayStart = 4): Day {
  const day = `${moment.getFullYear()}-${two(moment.getMonth() + 1)}-${two(moment.getDate())}`
  return moment.getHours() < dayStart ? addDays(day, -1) : day
}

export const addDays = (day: Day, n: number): Day => toDay(Date.parse(day) + n * DAY_MS)
export const daysBetween = (from: Day, to: Day): number => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)

/** 0 for Monday to 6 for Sunday. */
export const weekday = (day: Day): number => (new Date(Date.parse(day)).getUTCDay() + 6) % 7
/** The Monday of the week a day is in. */
export const weekOf = (day: Day): Day => addDays(day, -weekday(day))

export function eachDay(from: Day, to: Day): Day[] {
  return Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) => addDays(from, i))
}

export const maxDay = (a: Day, b: Day): Day => (a > b ? a : b)
export const minDay = (a: Day, b: Day): Day => (a < b ? a : b)
