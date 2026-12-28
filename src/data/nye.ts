// New Year's Eve 2026, taken from the client's "Last Feast of 2026" flyer.
// The flyer gives no sitting times and mentions no deposit -- confirm both with the restaurant and edit them here.
import { londonNow } from '../config'

export const NYE = {
  date: '2026-12-31',
  dateLabel: 'Thursday, 31 December 2026',
  title: 'The Last Feast of 2026',
  // Arrival times within Thursday's opening hours. Flip `full` to close one.
  times: [
    { value: '17:00', label: '5.00pm', full: false },
    { value: '17:30', label: '5.30pm', full: false },
    { value: '18:00', label: '6.00pm', full: false },
    { value: '18:30', label: '6.30pm', full: false },
    { value: '19:00', label: '7.00pm', full: false },
    { value: '19:30', label: '7.30pm', full: false },
    { value: '20:00', label: '8.00pm', full: false },
    { value: '20:30', label: '8.30pm', full: false },
    { value: '21:00', label: '9.00pm', full: false },
  ],
  /** Set to e.g. 20 to make guests acknowledge a 20% deposit before booking. 0 = no deposit wording. */
  depositPercent: 0,
  /** The database accepts at most this many guests in one booking. */
  maxGuests: 30,
}

export const NYE_PACKAGES = [
  { id: 'adult', label: 'Adult Feast', short: 'Adult', sub: 'Poppadoms & chutney, starter, main, side and dessert', price: 24.95, unit: 'per adult', guests: 1, children: 0 },
  { id: 'child', label: "Children's Feast", short: 'Child (4–11)', sub: 'Ages 4–11', price: 9.95, unit: 'per child', guests: 1, children: 1 },
  { id: 'family', label: 'Family of Four', short: 'Family of Four', sub: '2 adults + 2 children', price: 64.95, unit: 'per family', guests: 4, children: 2 },
] as const

export type NyePackageId = typeof NYE_PACKAGES[number]['id']

export const NYE_COURSES = ['Poppadoms & chutney', 'Starter', 'Main', 'Side', 'Dessert']
export const NYE_SMALL_PRINT = 'Selected exclusions apply • Drinks & extras ordered separately'

export const money = (n: number) => `£${n.toFixed(2)}`

/** The promotion (and booking form) switches itself off after New Year's Eve. */
export const nyeLive = (now = new Date()) => londonNow(now).iso <= NYE.date

/** On the night itself, arrival times that have already gone by can't be picked. */
export function timePassed(value: string, now = new Date()) {
  const t = londonNow(now)
  const [h, m] = value.split(':').map(Number)
  return t.iso === NYE.date && t.minutes >= h * 60 + m
}
