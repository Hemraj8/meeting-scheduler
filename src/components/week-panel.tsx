import type { HoursRange } from '@/lib/slots';
import { countHours, WEEKDAYS } from '@/lib/weekly-hours';
import { DayStrip } from './day-strip';

/** The whole week at a glance. It changes while the host edits, before anything is saved. */
export function WeekPanel({ hours, city }: { hours: HoursRange[]; city: string }) {
  const total = countHours(hours);

  return (
    <section className="week split">
      <div>
        <h2>Your week</h2>
        <p className="week-total">
          <strong style={{ '--total': Math.floor(total) } as React.CSSProperties}>{total}</strong>{' '}
          <span>{total === 1 ? 'hour' : 'hours'} open</span>
        </p>
        <p className="hint">Midnight to midnight in {city}.</p>
      </div>
      <ul>
        {WEEKDAYS.map((dayName, index) => {
          const ranges = hours.filter((range) => range.weekday === index + 1);
          return (
            <li
              key={dayName}
              className={ranges.length === 0 ? 'is-off' : undefined}
              style={{ '--order': index } as React.CSSProperties}
            >
              <span>{dayName.slice(0, 3)}</span>
              <span>{ranges.length === 0 ? 'Off' : `${countHours(ranges)} h`}</span>
              <DayStrip free={ranges} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
