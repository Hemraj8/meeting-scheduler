'use client';

import type { HoursRange } from '@/lib/slots';
import { formatMinute, WEEKDAYS } from '@/lib/weekly-hours';
import { DayStrip } from './day-strip';
import { Icon } from './icon';

const STEP = 15;
const TIMES = Array.from({ length: (24 * 60) / STEP + 1 }, (_, i) => i * STEP);

type Props = { hours: HoursRange[]; onChange: (hours: HoursRange[]) => void };

export function HoursEditor({ hours, onChange }: Props) {
  function update(target: HoursRange, change: Partial<HoursRange>) {
    onChange(hours.map((range) => (range === target ? { ...range, ...change } : range)));
  }

  function add(weekday: number) {
    // A second range starts an hour after the last one ends, which leaves a break.
    const lastEnd = Math.max(...hours.filter((r) => r.weekday === weekday).map((r) => r.endMinute));
    const startMinute = lastEnd > 0 ? Math.min(lastEnd + 60, 23 * 60) : 9 * 60;
    const endMinute = lastEnd > 0 ? Math.min(startMinute + 60, 24 * 60) : 17 * 60;
    onChange([...hours, { weekday, startMinute, endMinute }]);
  }

  return (
    <ul className="hours">
      {WEEKDAYS.map((dayName, index) => {
        const weekday = index + 1;
        const ranges = hours.filter((range) => range.weekday === weekday);
        return (
          <li key={dayName}>
            <span className="hours-day">{dayName}</span>
            <div className="hours-ranges">
              {ranges.length === 0 && <span className="muted">Not available</span>}
              {ranges.map((range, i) => (
                <div key={i} className="hours-range">
                  <TimeSelect
                    label={`${dayName}, start time`}
                    value={range.startMinute}
                    times={TIMES.slice(0, -1)}
                    onChange={(startMinute) => update(range, { startMinute })}
                  />
                  <span>to</span>
                  <TimeSelect
                    label={`${dayName}, end time`}
                    value={range.endMinute}
                    times={TIMES.slice(1)}
                    onChange={(endMinute) => update(range, { endMinute })}
                  />
                  <button
                    type="button"
                    className="icon-button"
                    title="Remove"
                    aria-label={`Remove ${formatMinute(range.startMinute)} to ${formatMinute(range.endMinute)} on ${dayName}`}
                    onClick={() => onChange(hours.filter((other) => other !== range))}
                  >
                    <Icon name="trash" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="icon-button"
              title="Add hours"
              aria-label={`Add hours on ${dayName}`}
              onClick={() => add(weekday)}
            >
              <Icon name="plus" />
            </button>
            <DayStrip free={ranges} />
          </li>
        );
      })}
    </ul>
  );
}

type TimeSelectProps = {
  label: string;
  value: number;
  times: number[];
  onChange: (minute: number) => void;
};

function TimeSelect({ label, value, times, onChange }: TimeSelectProps) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {times.map((minute) => (
        <option key={minute} value={minute}>
          {formatMinute(minute)}
        </option>
      ))}
    </select>
  );
}
