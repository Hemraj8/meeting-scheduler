'use client';

import { DateTime } from 'luxon';
import { Icon } from './icon';

type Props = {
  /** "2027-01" */
  month: string;
  /** Days with at least one free time, like "2027-01-04". */
  freeDays: Set<string>;
  selectedDay: string | undefined;
  today: string;
  onSelectDay: (day: string) => void;
  onChangeMonth: (month: string) => void;
};

export function MonthCalendar({
  month,
  freeDays,
  selectedDay,
  today,
  onSelectDay,
  onChangeMonth,
}: Props) {
  // These are dates on a wall calendar, not moments. UTC has no clock changes, so
  // it is a safe zone to count days in.
  const firstDay = DateTime.fromISO(month, { zone: 'utc', locale: 'en' });
  const days = Array.from({ length: firstDay.daysInMonth! }, (_, i) => firstDay.plus({ days: i }));

  const freeMonths = [...freeDays].map((day) => day.slice(0, 7));
  const hasEarlier = freeMonths.some((free) => free < month);
  const hasLater = freeMonths.some((free) => free > month);
  const move = (months: number) => onChangeMonth(firstDay.plus({ months }).toFormat('yyyy-MM'));

  return (
    <div className="calendar">
      <div className="calendar-head">
        <h2 aria-live="polite">{firstDay.toFormat('LLLL yyyy')}</h2>
        <button type="button" aria-label="Previous month" disabled={!hasEarlier} onClick={() => move(-1)}>
          <Icon name="caret-left" />
        </button>
        <button type="button" aria-label="Next month" disabled={!hasLater} onClick={() => move(1)}>
          <Icon name="caret-right" />
        </button>
      </div>
      <div className="calendar-grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name) => (
          <span key={name} className="calendar-weekday" aria-hidden="true">
            {name}
          </span>
        ))}
        {days.map((day) => {
          const key = day.toISODate()!;
          const isFree = freeDays.has(key);
          return (
            <button
              key={key}
              type="button"
              style={
                {
                  // Puts the 1st under its weekday. The other days follow on their own.
                  gridColumnStart: day.day === 1 ? day.weekday : undefined,
                  // Column plus row, so the days appear corner to corner.
                  '--order': day.weekday - 1 + Math.floor((day.day + firstDay.weekday - 2) / 7),
                } as React.CSSProperties
              }
              className={key === today ? 'is-today' : undefined}
              disabled={!isFree}
              aria-pressed={key === selectedDay}
              aria-label={`${day.toFormat('cccc d LLLL')}${isFree ? '' : ', no free times'}`}
              onClick={() => onSelectDay(key)}
            >
              {day.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
