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
