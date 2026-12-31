import { IANAZone } from 'luxon';

// Some browsers, and Node, still report the old names of these zones. Both names
// mean the same zone, but people look for the current one.
const CURRENT_NAMES: Record<string, string> = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Europe/Kiev': 'Europe/Kyiv',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
};

export const currentName = (zone: string) => CURRENT_NAMES[zone] ?? zone;

export const isTimeZone = (zone: string) => IANAZone.isValidZone(zone);

/** "America/New_York" reads better as "America/New York". */
export const zoneLabel = (zone: string) => zone.replaceAll('_', ' ');

export function getBrowserTimeZone(): string {
  return currentName(Intl.DateTimeFormat().resolvedOptions().timeZone);
}

export const ALL_TIME_ZONES = [
  ...new Set(['UTC', ...Intl.supportedValuesOf('timeZone').map(currentName)]),
].sort();
