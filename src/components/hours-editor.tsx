'use client';

import type { HoursRange } from '@/lib/slots';
import { findHoursProblem, formatMinute, WEEKDAYS } from '@/lib/weekly-hours';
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

  /** Gives every other day that is on the hours of this one. Days off stay off. */
  function copy(from: number) {
    const source = hours.filter((range) => range.weekday === from);
    const openDays = [...new Set(hours.map((range) => range.weekday))];
    onChange(openDays.flatMap((weekday) => source.map((range) => ({ ...range, weekday }))));
  }

  return (
    <ul className="hours">
      {WEEKDAYS.map((dayName, index) => {
        const weekday = index + 1;
        const ranges = hours.filter((range) => range.weekday === weekday);
        const isOn = ranges.length > 0;
        const isWrong = findHoursProblem(ranges) !== undefined;
        return (
          <li key={dayName}>
            <label className="hours-day">
              <input
                type="checkbox"
                role="switch"
                className="switch"
                checked={isOn}
                onChange={() =>
                  isOn ? onChange(hours.filter((range) => range.weekday !== weekday)) : add(weekday)
                }
              />
              {dayName}
            </label>
            {!isOn && <span className="muted hours-off">Not available</span>}
            {isOn && (
              <>
                <div className={isWrong ? 'hours-ranges is-wrong' : 'hours-ranges'}>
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
                        title="Remove"
                        aria-label={`Remove ${formatMinute(range.startMinute)} to ${formatMinute(range.endMinute)} on ${dayName}`}
                        onClick={() => onChange(hours.filter((other) => other !== range))}
                      >
                        <Icon name="x" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="hours-tools">
                  <button
                    type="button"
                    className="icon-button"
                    title="Add hours"
                    aria-label={`Add hours on ${dayName}`}
                    onClick={() => add(weekday)}
                  >
                    <Icon name="plus" />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    title="Copy to all days that are on"
                    aria-label={`Copy ${dayName}’s hours to all days that are on`}
                    onClick={() => copy(weekday)}
                  >
                    <Icon name="copy" />
                  </button>
                </div>
              </>
            )}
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
