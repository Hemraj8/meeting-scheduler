import { describe, expect, it } from 'vitest';
import {
  dayKey,
  formatDate,
  formatDay,
  formatDayParts,
  formatTime,
  formatWeek,
  isDate,
  minuteOfDay,
} from '@/lib/format';
import { cityOf, currentName, isTimeZone, listTimeZones } from '@/lib/time-zones';

const NEW_YEAR = '2027-01-01T00:30:00Z';

describe('formatting a moment', () => {
  it.each([
    ['UTC', 'Friday 1 January', '12:30 AM', '2027-01-01', 30],
    ['America/New_York', 'Thursday 31 December', '7:30 PM', '2026-12-31', 1170],
    ['Asia/Kathmandu', 'Friday 1 January', '6:15 AM', '2027-01-01', 375], // 5 h 45 min ahead
    ['Pacific/Kiritimati', 'Friday 1 January', '2:30 PM', '2027-01-01', 870], // 14 h ahead
  ])('is right in %s', (zone, day, time, key, minute) => {
    expect(formatDay(NEW_YEAR, zone)).toBe(day);
    expect(formatTime(NEW_YEAR, zone)).toBe(time);
    expect(dayKey(NEW_YEAR, zone)).toBe(key);
    expect(minuteOfDay(NEW_YEAR, zone)).toBe(minute);
  });

  it('names a week by its first and last day', () => {
    expect(formatWeek('2027-01-04')).toBe('4 – 10 January');
    expect(formatWeek('2027-03-29')).toBe('29 March – 4 April');
    expect(formatWeek('2026-12-28')).toBe('28 December – 3 January');
  });

  it('gives the parts of a day', () => {
    const parts = { weekday: 'Fri', number: '1', month: 'Jan' };
    expect(formatDayParts(NEW_YEAR, 'UTC')).toEqual(parts);
  });
});

describe('dates without a time', () => {
  it('formats them the same everywhere', () => {
    expect(formatDate('2027-12-24')).toBe('Friday 24 December 2027');
  });

  it.each(['2027-02-29', '2027-13-01', '24-12-2027', '12027-01-01', '', "2027-01-01'"])(
    'does not accept "%s"',
    (text) => expect(isDate(text)).toBe(false),
  );

  it('accepts 29 February in a leap year', () => {
    expect(isDate('2028-02-29')).toBe(true);
  });
});

describe('time zones', () => {
  it('lists each zone once, and all of them are valid', () => {
    const zones = listTimeZones();
    expect(new Set(zones).size).toBe(zones.length);
    expect(zones.filter((zone) => !isTimeZone(zone))).toEqual([]);
    expect(zones).toContain('UTC');
  });

  it('uses current names, and a readable city', () => {
    expect(currentName('Asia/Calcutta')).toBe('Asia/Kolkata');
    expect(cityOf('America/Argentina/Buenos_Aires')).toBe('Buenos Aires');
    expect(cityOf('UTC')).toBe('UTC');
  });
});
