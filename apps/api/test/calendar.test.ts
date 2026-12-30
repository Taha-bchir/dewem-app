import { describe, expect, it } from 'vitest';
import {
  daysBetween,
  localDay,
  periodRange,
  startOfDay,
} from '../src/lib/calendar';

describe('periodRange', () => {
  it.each([
    ['day', '2026-12-29', '2026-12-29', '2026-12-29'],
    // A Tuesday, a Monday and a Sunday of the same week
    ['week', '2026-12-29', '2026-12-28', '2027-01-03'],
    ['week', '2026-12-28', '2026-12-28', '2027-01-03'],
    ['week', '2027-01-03', '2026-12-28', '2027-01-03'],
    ['month', '2026-12-29', '2026-12-01', '2026-12-31'],
    ['month', '2028-02-10', '2028-02-01', '2028-02-29'],
    ['month', '2027-02-28', '2027-02-01', '2027-02-28'],
  ] as const)('%s around %s', (period, date, from, to) => {
    expect(periodRange(period, date)).toEqual({ from, to });
  });
});

it('daysBetween lists both ends, across months', () => {
  expect(daysBetween('2026-12-30', '2027-01-02')).toEqual([
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
  ]);
});

describe('time zones', () => {
  it('localDay depends on the zone, not on UTC', () => {
    const moment = new Date('2026-12-29T23:30:00Z');
    expect(localDay(moment, 'UTC')).toBe('2026-12-29');
    expect(localDay(moment, 'Europe/Paris')).toBe('2026-12-30');
    expect(localDay(moment, 'America/New_York')).toBe('2026-12-29');
  });

  it.each([
    ['UTC', '2026-12-29', '2026-12-29T00:00:00.000Z'],
    ['Europe/Paris', '2026-12-29', '2026-12-28T23:00:00.000Z'],
    // The clocks change later that day, or changed the day before
    ['Europe/Paris', '2026-03-29', '2026-03-28T23:00:00.000Z'],
    ['Europe/Paris', '2026-03-30', '2026-03-29T22:00:00.000Z'],
    ['Europe/Paris', '2026-10-26', '2026-10-25T23:00:00.000Z'],
    ['Asia/Kolkata', '2026-12-29', '2026-12-28T18:30:00.000Z'],
    ['Pacific/Kiritimati', '2026-12-29', '2026-12-28T10:00:00.000Z'],
    // Midnight does not exist: the clocks jump from 00:00 to 01:00
    ['Africa/Cairo', '2026-04-24', '2026-04-23T22:00:00.000Z'],
  ])('startOfDay in %s on %s', (timeZone, date, expected) => {
    expect(startOfDay(date, timeZone).toISOString()).toBe(expected);
  });
});
