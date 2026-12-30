import type { MealHistoryPeriod } from '@dewem/validators';

/** Calendar days are `YYYY-MM-DD` strings, so they compare and sort as text. */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const toDay = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(date: string, days: number): string {
  return toDay(new Date(utc(date).getTime() + days * DAY_MS));
}

/** The first and last day of the day, week (Monday to Sunday) or month around a date. */
export function periodRange(period: MealHistoryPeriod, date: string) {
  if (period === 'day') return { from: date, to: date };
  if (period === 'week') {
    const daysSinceMonday = (utc(date).getUTCDay() + 6) % 7;
    const from = addDays(date, -daysSinceMonday);
    return { from, to: addDays(from, 6) };
  }
  const [year, month] = date.split('-').map(Number) as [number, number];
  // Day 0 of the next month is the last day of this one.
  return {
    from: `${date.slice(0, 7)}-01`,
    to: toDay(new Date(Date.UTC(year, month, 0))),
  };
}

/** Every day from `from` to `to`, both included. */
export function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

/** How far a time zone's clocks are ahead of UTC at one moment, in milliseconds. */
function offsetAt(time: number, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
      .formatToParts(time)
      .map(({ type, value }) => [type, Number(value)]),
  ) as Record<'year' | 'month' | 'day' | 'hour' | 'minute' | 'second', number>;
  const local = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return local - Math.floor(time / 1000) * 1000;
}

/** The calendar day it is at a moment, in a time zone. */
export function localDay(moment: Date, timeZone: string): string {
  const time = moment.getTime();
  return toDay(new Date(time + offsetAt(time, timeZone)));
}

/** The moment a calendar day starts in a time zone, also when the clocks change. */
export function startOfDay(date: string, timeZone: string): Date {
  const midnight = utc(date).getTime();
  const before = offsetAt(midnight - DAY_MS, timeZone);
  const after = offsetAt(midnight + DAY_MS, timeZone);
  for (const offset of [before, after]) {
    const time = midnight - offset;
    if (offsetAt(time, timeZone) === offset) return new Date(time);
  }
  // The clocks skip midnight itself: the day starts when they jump.
  return new Date(midnight - before);
}
