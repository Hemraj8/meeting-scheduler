'use client';

import { DateTime } from 'luxon';
import { formatTime, formatWeek, minuteOfDay } from '@/lib/format';
import { Icon } from './icon';

type Props = {
  /** A day that has to be in the week, like "2027-01-04". */
  day: string;
  slotsByDay: Map<string, string[]>;
  timeZone: string;
  today: string;
  onSelectSlot: (slot: string) => void;
  onChangeDay: (day: string) => void;
};

/**
 * All free times of one week, one column for each day. The same time is on the same row
 * in every column, so a gap in a column is time that isn't free.
 */
export function WeekTimes({ day, slotsByDay, timeZone, today, onSelectSlot, onChangeDay }: Props) {
  // Weeks are counted from today and not from Monday. On a Friday, a week from Monday
  // would be almost over. These are dates on a wall calendar, so UTC, as in the month.
  const firstDay = DateTime.fromISO(today, { zone: 'utc', locale: 'en' });
  const daysAhead = DateTime.fromISO(day, { zone: 'utc' }).diff(firstDay, 'days').days;
  const weekStart = firstDay.plus({ days: Math.floor(daysAhead / 7) * 7 });
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = weekStart.plus({ days: i });
    const key = date.toISODate()!;
    return { date, key, slots: slotsByDay.get(key) ?? [] };
  });

  // The arrows jump over weeks without free times, such as a holiday.
  const freeDays = [...slotsByDay.keys()];
  const earlier = freeDays.findLast((freeDay) => freeDay < days[0].key);
  const later = freeDays.find((freeDay) => freeDay > days[6].key);

  const startMinutes = days.flatMap(({ slots }) => slots.map((slot) => minuteOfDay(slot, timeZone)));
  const rows = [...new Set(startMinutes)].sort((a, b) => a - b);

  return (
    <div className="week-times">
      <div className="calendar-head">
        <h2 aria-live="polite">{formatWeek(days[0].key)}</h2>
        <button
          type="button"
          aria-label="Previous week"
          disabled={!earlier}
          onClick={() => onChangeDay(earlier!)}
        >
          <Icon name="caret-left" />
        </button>
        <button
          type="button"
          aria-label="Next week"
          disabled={!later}
          onClick={() => onChangeDay(later!)}
        >
          <Icon name="caret-right" />
        </button>
      </div>
      <div className="week-scroll">
        {/* A new key makes a new table, so each week appears with its own animation. */}
        <table key={days[0].key}>
          <thead>
            <tr>
              {days.map(({ date, key, slots }) => (
                <th key={key} scope="col" className={slots.length === 0 ? 'muted' : undefined}>
                  {date.toFormat('ccc')}
                  <strong className={key === today ? 'is-today' : undefined}>{date.day}</strong>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((minute, row) => (
              <tr key={minute}>
                {days.map(({ date, key, slots }, column) => (
                  <td key={key}>
                    {/* Two at once on the day the clocks go back, when an hour happens twice. */}
                    {slots
                      .filter((slot) => minuteOfDay(slot, timeZone) === minute)
                      .map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          style={{ '--order': row + column } as React.CSSProperties}
                          aria-label={`${date.toFormat('cccc d LLLL')}, ${formatTime(slot, timeZone)}`}
                          onClick={() => onSelectSlot(slot)}
                        >
                          {formatTime(slot, timeZone)}
                        </button>
                      ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
