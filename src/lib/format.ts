import { DateTime } from 'luxon';

// Every date on screen goes through here with an explicit time zone. The locale is
// fixed too: the server and the browser have to produce the same text.
const inZone = (moment: Date | string, timeZone: string) =>
  DateTime.fromJSDate(new Date(moment), { zone: timeZone }).setLocale('en');

/** "2027-01-04", for grouping and comparing days. */
export const dayKey = (moment: Date | string, timeZone: string) =>
  inZone(moment, timeZone).toFormat('yyyy-MM-dd');

/** "Monday 4 January" */
export const formatDay = (moment: Date | string, timeZone: string) =>
  inZone(moment, timeZone).toFormat('cccc d LLLL');

/** "9:00 AM" */
export const formatTime = (moment: Date | string, timeZone: string) =>
  inZone(moment, timeZone).toFormat('h:mm a');

/** "9:00 AM – 9:30 AM" */
export const formatTimeRange = (start: Date | string, end: Date | string, timeZone: string) =>
  `${formatTime(start, timeZone)} – ${formatTime(end, timeZone)}`;

/** A day in three parts, to set the number large: "Mon", "4" and "Jan". */
export function formatDayParts(moment: Date | string, timeZone: string) {
  const day = inZone(moment, timeZone);
  return { weekday: day.toFormat('ccc'), number: day.toFormat('d'), month: day.toFormat('LLL') };
}

/** Minutes since midnight on that zone's clock: 9:30 AM is 570. */
export function minuteOfDay(moment: Date | string, timeZone: string): number {
  const { hour, minute } = inZone(moment, timeZone);
  return hour * 60 + minute;
}

/** "Friday 24 December 2027", for a date without a time, like "2027-12-24". */
export const formatDate = (date: string) =>
  DateTime.fromISO(date, { zone: 'utc', locale: 'en' }).toFormat('cccc d LLLL yyyy');

/** "4 – 10 January", for the week that starts on this date. */
export function formatWeek(firstDay: string): string {
  const first = DateTime.fromISO(firstDay, { zone: 'utc', locale: 'en' });
  const last = first.plus({ days: 6 });
  const isOneMonth = first.month === last.month;
  return `${first.toFormat(isOneMonth ? 'd' : 'd LLLL')} – ${last.toFormat('d LLLL')}`;
}

/** True for a real date written like "2027-12-24". "2027-02-30" is not one. */
export const isDate = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && DateTime.fromISO(text, { zone: 'utc' }).isValid;
