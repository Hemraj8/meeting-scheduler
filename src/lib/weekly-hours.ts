import type { HoursRange } from './slots';

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const MEETING_LENGTHS = [15, 30, 45, 60, 90];
export const GAP_LENGTHS = [0, 5, 10, 15, 30];

/** What a new host starts with, so their link works right away. */
export const DEFAULT_HOURS: HoursRange[] = [1, 2, 3, 4, 5].map((weekday) => ({
  weekday,
  startMinute: 9 * 60,
  endMinute: 17 * 60,
}));

/** 540 becomes "9:00 AM". */
export function formatMinute(minute: number): string {
  if (minute === 24 * 60) return 'Midnight';
  const hour = Math.floor(minute / 60);
  const minutes = String(minute % 60).padStart(2, '0');
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** Returns what is wrong with the hours, or undefined if they are fine. */
export function findHoursProblem(hours: HoursRange[]): string | undefined {
  for (const [index, dayName] of WEEKDAYS.entries()) {
    const ranges = hours
      .filter((range) => range.weekday === index + 1)
      .sort((a, b) => a.startMinute - b.startMinute);

    for (const [i, range] of ranges.entries()) {
      if (range.startMinute >= range.endMinute) {
        return `${dayName}: the end time has to be after the start time.`;
      }
      const previous = ranges[i - 1];
      if (previous && range.startMinute < previous.endMinute) {
        return `${dayName}: two ranges overlap.`;
      }
    }
  }
}

/** Reads the hours the settings form sends as JSON. Returns undefined if it is malformed. */
export function parseHours(json: string): HoursRange[] | undefined {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return undefined;
  }
  if (!Array.isArray(value) || value.length > 50 || !value.every(isHoursRange)) return undefined;
  return value.map(({ weekday, startMinute, endMinute }) => ({ weekday, startMinute, endMinute }));
}

function isHoursRange(value: unknown): value is HoursRange {
  if (typeof value !== 'object' || value === null) return false;
  const { weekday, startMinute, endMinute } = value as Record<string, unknown>;
  return (
    isIntegerBetween(weekday, 1, 7) &&
    isIntegerBetween(startMinute, 0, 1440) &&
    isIntegerBetween(endMinute, 0, 1440)
  );
}

function isIntegerBetween(value: unknown, min: number, max: number): boolean {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}
