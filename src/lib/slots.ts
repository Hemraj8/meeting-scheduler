import { DateTime } from 'luxon';

/** How far ahead guests can book, counted in the host's days. */
export const BOOKING_WINDOW_DAYS = 60;
/** Nobody can book a meeting that starts sooner than this. */
export const MINIMUM_NOTICE_MINUTES = 60;

/** One range on one weekday, in minutes on the host's clock. 540 is 9:00. */
export type HoursRange = { weekday: number; startMinute: number; endMinute: number };

/** Dates like "2027-12-24" on the host's calendar, both included. */
export type DaysOff = { firstDay: string; lastDay: string };

export type BusyTime = { startsAt: Date; endsAt: Date };

type SlotOptions = {
  hours: HoursRange[];
  timeZone: string;
  meetingMinutes: number;
  gapMinutes: number;
  daysOff: DaysOff[];
  busy: BusyTime[];
  now: Date;
};

/**
 * Works out every start time a guest can book, oldest first.
 *
 * It walks through the host's calendar day by day and turns each range of hours
 * into exact moments. Doing that per date, and not once for the whole week, is
 * what keeps "9:00" at 9:00 when the clocks change.
 */
export function getFreeSlots(options: SlotOptions): Date[] {
  const { hours, timeZone, meetingMinutes, gapMinutes, daysOff, busy, now } = options;
  const firstDay = DateTime.fromJSDate(now, { zone: timeZone }).startOf('day');
  const earliestStart = now.getTime() + MINIMUM_NOTICE_MINUTES * 60_000;
  const meetingLength = meetingMinutes * 60_000;
  const gap = gapMinutes * 60_000;
  const slots: Date[] = [];

  for (let offset = 0; offset < BOOKING_WINDOW_DAYS; offset++) {
    const day = firstDay.plus({ days: offset });
    if (daysOff.some((off) => isDayOff(day, off))) continue;

    const ranges = hours
      .filter((range) => range.weekday === day.weekday)
      .sort((a, b) => a.startMinute - b.startMinute);

    for (const range of ranges) {
      const rangeEnd = atMinute(day, range.endMinute).toMillis();
      let start = atMinute(day, range.startMinute).toMillis();

      // A meeting has to finish inside the range, so 9:00-10:15 with 30 minute
      // meetings gives 9:00 and 9:30, not 10:00.
      while (start + meetingLength <= rangeEnd) {
        // The gap counts on both sides, so the time we check is wider than the meeting.
        const needed = {
          startsAt: new Date(start - gap),
          endsAt: new Date(start + meetingLength + gap),
        };
        const isTaken = busy.some((booking) => overlaps(needed, booking));
        if (start >= earliestStart && !isTaken) slots.push(new Date(start));
        start += meetingLength;
      }
    }
  }

  return slots;
}

/**
 * The moment the host's clock shows this time on this day.
 *
 * Adding the minutes to midnight would be wrong twice a year: on the day the
 * clocks go forward, midnight plus 9 hours is 10:00. Setting the hour isn't.
 */
function atMinute(day: DateTime, minute: number): DateTime {
  if (minute === 24 * 60) return day.plus({ days: 1 }).startOf('day');
  return day.set({ hour: Math.floor(minute / 60), minute: minute % 60 });
}

function isDayOff(day: DateTime, { firstDay, lastDay }: DaysOff): boolean {
  // Dates written year-month-day sort the same as text, so this needs no conversion.
  const date = day.toFormat('yyyy-MM-dd');
  return firstDay <= date && date <= lastDay;
}

/** Back-to-back meetings don't overlap: one may start exactly when another ends. */
function overlaps(a: BusyTime, b: BusyTime): boolean {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}
