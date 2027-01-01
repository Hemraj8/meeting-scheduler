import { formatDay, formatTime, minuteOfDay } from '@/lib/format';
import { cityOf } from '@/lib/time-zones';
import { DayStrip, isNight } from './day-strip';

export type Person = { name: string; timeZone: string };

type Props = { startsAt: Date | string; meetingMinutes: number; people: Person[] };

/** One meeting on the clock of everyone who joins. People in the same zone share a clock. */
export function Clocks({ startsAt, meetingMinutes, people }: Props) {
  const endsAt = new Date(new Date(startsAt).getTime() + meetingMinutes * 60_000);
  const timeZones = [...new Set(people.map((person) => person.timeZone))];

  return (
    <div className="clocks">
      {timeZones.map((timeZone) => {
        const names = people.filter((person) => person.timeZone === timeZone).map((p) => p.name);
        const startMinute = minuteOfDay(startsAt, timeZone);
        return (
          <div key={timeZone} className={isNight(startMinute) ? 'clock is-night' : 'clock'}>
            <p className="clock-who">
              <strong>{names.join(' and ')}</strong>
              <span className="muted">{cityOf(timeZone)}</span>
            </p>
            <p className="clock-time">{formatTime(startsAt, timeZone)}</p>
            <p>
              {formatDay(startsAt, timeZone)}, until {formatTime(endsAt, timeZone)}
            </p>
            <DayStrip meeting={{ startMinute, endMinute: startMinute + meetingMinutes }} />
          </div>
        );
      })}
    </div>
  );
}
