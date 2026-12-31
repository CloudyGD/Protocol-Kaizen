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

/** Day strings and day numbers are looked up many thousands of times, so both directions are remembered. */
const numbers = new Map<Day, number>()
const names = new Map<number, Day>()
function numberOf(day: Day): number {
  let n = numbers.get(day)
  if (n === undefined) numbers.set(day, (n = Math.round(Date.parse(day) / DAY_MS)))
  return n
}
function nameOf(n: number): Day {
  let day = names.get(n)
  if (day === undefined) names.set(n, (day = toDay(n * DAY_MS)))
  return day
}

export const addDays = (day: Day, n: number): Day => nameOf(numberOf(day) + n)
export const daysBetween = (from: Day, to: Day): number => numberOf(to) - numberOf(from)

/** 0 for Monday to 6 for Sunday. */
export const weekday = (day: Day): number => (((numberOf(day) + 3) % 7) + 7) % 7
/** The Monday of the week a day is in. */
export const weekOf = (day: Day): Day => addDays(day, -weekday(day))

export function eachDay(from: Day, to: Day): Day[] {
  const first = numberOf(from), n = Math.max(0, numberOf(to) - first + 1)
  const days = new Array<Day>(n)
  for (let i = 0; i < n; i++) days[i] = nameOf(first + i)
  return days
}

export const maxDay = (a: Day, b: Day): Day => (a > b ? a : b)
export const minDay = (a: Day, b: Day): Day => (a < b ? a : b)
