import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';
import { getFreeSlots, type HoursRange } from '@/lib/slots';

const MONDAY = 1;
const SUNDAY = 7;
const nineToFive = (weekday: number): HoursRange => ({ weekday, startMinute: 540, endMinute: 1020 });

/** Free slots with defaults, so each test only states what it is about. */
function slots(options: Partial<Parameters<typeof getFreeSlots>[0]>) {
  return getFreeSlots({
    hours: [nineToFive(MONDAY)],
    timeZone: 'UTC',
    meetingMinutes: 60,
    gapMinutes: 0,
    daysOff: [],
    busy: [],
    now: new Date('2027-01-01T00:00:00Z'), // a Friday
    ...options,
  }).map((slot) => slot.toISOString());
}

const onDate = (all: string[], date: string) => all.filter((slot) => slot.startsWith(date));

describe('getFreeSlots', () => {
  it('fills a range with back-to-back meetings', () => {
    const monday = onDate(slots({}), '2027-01-04');
    expect(monday).toHaveLength(8);
    expect(monday[0]).toBe('2027-01-04T09:00:00.000Z');
    expect(monday.at(-1)).toBe('2027-01-04T16:00:00.000Z');
  });

  it('leaves out a meeting that would run past the end of the range', () => {
    const hours = [{ weekday: MONDAY, startMinute: 540, endMinute: 615 }]; // 9:00-10:15
    expect(onDate(slots({ hours, meetingMinutes: 30 }), '2027-01-04')).toEqual([
      '2027-01-04T09:00:00.000Z',
      '2027-01-04T09:30:00.000Z',
    ]);
  });

  it('keeps a break between two ranges on the same day', () => {
    const hours = [
      { weekday: MONDAY, startMinute: 840, endMinute: 900 }, // 14:00-15:00
      { weekday: MONDAY, startMinute: 540, endMinute: 600 }, // 9:00-10:00
    ];
    expect(onDate(slots({ hours }), '2027-01-04')).toEqual([
      '2027-01-04T09:00:00.000Z',
      '2027-01-04T14:00:00.000Z',
    ]);
  });

  it('can end a range at midnight', () => {
    const hours = [{ weekday: MONDAY, startMinute: 1380, endMinute: 1440 }]; // 23:00-24:00
    expect(slots({ hours })[0]).toBe('2027-01-04T23:00:00.000Z');
  });

  it('leaves out every slot a booking touches', () => {
    // 9:30-10:30 blocks both the 9:00 and the 10:00 slot.
    const busy = [
      { startsAt: new Date('2027-01-04T09:30:00Z'), endsAt: new Date('2027-01-04T10:30:00Z') },
    ];
    expect(slots({ busy })[0]).toBe('2027-01-04T11:00:00.000Z');
  });

  it('keeps the slots right before and right after a booking', () => {
    const busy = [
      { startsAt: new Date('2027-01-04T10:00:00Z'), endsAt: new Date('2027-01-04T11:00:00Z') },
    ];
    expect(onDate(slots({ busy }), '2027-01-04').slice(0, 2)).toEqual([
      '2027-01-04T09:00:00.000Z',
      '2027-01-04T11:00:00.000Z',
    ]);
  });

  it('keeps a gap before and after a booking', () => {
    const busy = [
      { startsAt: new Date('2027-01-04T11:00:00Z'), endsAt: new Date('2027-01-04T12:00:00Z') },
    ];
    expect(onDate(slots({ busy, gapMinutes: 15 }), '2027-01-04').slice(0, 3)).toEqual([
      '2027-01-04T09:00:00.000Z', // not 10:00, which ends right when the booking starts
      '2027-01-04T13:00:00.000Z', // not 12:00, which starts right when it ends
      '2027-01-04T14:00:00.000Z',
    ]);
  });

  it('needs one hour of notice', () => {
    const now = new Date('2027-01-04T10:01:00Z');
    expect(slots({ now })[0]).toBe('2027-01-04T12:00:00.000Z');
  });

  it('stops after the booking window', () => {
    // 1 January plus 60 days: the last day is 1 March, which is a Monday.
    expect(slots({}).at(-1)).toBe('2027-03-01T16:00:00.000Z');
  });
});

describe('days off', () => {
  it('blocks every day of the range, including the first and the last', () => {
    const daysOff = [{ firstDay: '2027-01-04', lastDay: '2027-01-11' }]; // two Mondays
    expect(slots({ daysOff })[0]).toBe('2027-01-18T09:00:00.000Z');
  });

  it("counts days on the host's calendar, not in UTC", () => {
    // Monday 4 January, 9:00 in Auckland is Sunday the 3rd in UTC.
    const daysOff = [{ firstDay: '2027-01-04', lastDay: '2027-01-04' }];
    expect(slots({ daysOff, timeZone: 'Pacific/Auckland' })[0]).toBe('2027-01-10T20:00:00.000Z');
  });
});

describe('time zones', () => {
  it("reads the hours on the host's clock", () => {
    // 9:00 in Kolkata is 3:30 in UTC.
    expect(slots({ timeZone: 'Asia/Kolkata' })[0]).toBe('2027-01-04T03:30:00.000Z');
  });

  it("uses the host's weekday, even when it is another day in UTC", () => {
    // Monday 9:00 in Auckland is still Sunday evening in UTC.
    expect(slots({ timeZone: 'Pacific/Auckland' })[0]).toBe('2027-01-03T20:00:00.000Z');
  });

  it('keeps 9:00 at 9:00 when New York changes its clocks', () => {
    // The clocks go forward on Sunday 14 March 2027.
    const all = slots({ timeZone: 'America/New_York', now: new Date('2027-03-01T00:00:00Z') });
    expect(onDate(all, '2027-03-08')[0]).toBe('2027-03-08T14:00:00.000Z');
    expect(onDate(all, '2027-03-15')[0]).toBe('2027-03-15T13:00:00.000Z');
  });

  it('starts at 9:00 on the very day the clocks change', () => {
    const all = slots({
      hours: [nineToFive(SUNDAY)],
      timeZone: 'America/New_York',
      now: new Date('2027-03-13T12:00:00Z'),
    });
    const first = DateTime.fromISO(all[0], { zone: 'America/New_York' });
    expect(first.toFormat('yyyy-MM-dd HH:mm')).toBe('2027-03-14 09:00');
  });

  it('skips the hour that does not exist and offers the repeated hour twice', () => {
    const hours = [{ weekday: SUNDAY, startMinute: 60, endMinute: 240 }]; // 1:00-4:00
    const timeZone = 'America/New_York';
    const spring = slots({ hours, timeZone, now: new Date('2027-03-13T12:00:00Z') });
    const autumn = slots({ hours, timeZone, now: new Date('2027-11-06T12:00:00Z') });
    expect(onDate(spring, '2027-03-14')).toHaveLength(2);
    expect(onDate(autumn, '2027-11-07')).toHaveLength(4);
  });
});
