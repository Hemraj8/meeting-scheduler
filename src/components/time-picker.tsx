'use client';

import { useMemo, useState } from 'react';
import { dayKey, formatDay, formatTime, minuteOfDay } from '@/lib/format';
import { Clocks, type Person } from './clocks';
import { Icon } from './icon';
import { MonthCalendar } from './month-calendar';
import { TimeZoneSelect } from './time-zone-select';
import { useBrowserTimeZone } from './use-browser-time-zone';

type Props = {
  /** Every free start time, as UTC text like "2027-01-04T09:00:00.000Z". */
  slots: string[];
  meetingMinutes: number;
  timeZones: string[];
  /** Everyone who joins besides the visitor, so the visitor sees the time on their clocks. */
  others: Person[];
  /** Shown above the calendar, for example when a time was just taken. */
  message?: React.ReactNode;
  /** What to show once a time is chosen: the rest of the form. */
  children: (slot: string, timeZone: string) => React.ReactNode;
};

/** Calendar, times and time zone. Used for booking a meeting and for moving one. */
export function TimePicker({
  slots,
  meetingMinutes,
  timeZones,
  others,
  message,
  children,
}: Props) {
  const browserZone = useBrowserTimeZone();
  const [chosenZone, setChosenZone] = useState<string>();
  const [chosenMonth, setChosenMonth] = useState<string>();
  const [chosenDay, setChosenDay] = useState<string>();
  const [chosenSlot, setChosenSlot] = useState<string>();

  const timeZone = chosenZone ?? browserZone;

  // The slots are moments. Which day they fall on depends on the guest's zone, so
  // this runs again when the guest changes it.
  const slotsByDay = useMemo(() => {
    const byDay = new Map<string, string[]>();
    if (!timeZone) return byDay;
    for (const slot of slots) {
      const day = dayKey(slot, timeZone);
      byDay.set(day, [...(byDay.get(day) ?? []), slot]);
    }
    return byDay;
  }, [slots, timeZone]);

  if (!timeZone) return <p className="picker muted">Loading times…</p>;
  if (slots.length === 0) {
    return (
      <div className="picker">
        <p className="picker-message message">
          There are no free times right now. Please check again later.
        </p>
      </div>
    );
  }

  // After a failed booking the server sends new slots without the taken one. This
  // check then brings the guest back to the list of times.
  const slot = chosenSlot && slots.includes(chosenSlot) ? chosenSlot : undefined;
  // The chosen day, or the next one with free times if it has none left. Days are in
  // order because the slots are, and text like "2027-01-04" compares like dates do.
  const days = [...slotsByDay.keys()];
  const day = days.find((freeDay) => !chosenDay || freeDay >= chosenDay) ?? days[0];
  const month = chosenMonth ?? day.slice(0, 7);

  function changeZone(zone: string) {
    setChosenZone(zone);
    // A chosen time can be on another day in the new zone. Without one, stay on this day.
    setChosenDay(slot ? dayKey(slot, zone) : day);
    setChosenMonth(undefined);
  }

  return (
    <div className={slot ? 'picker has-time' : 'picker'}>
      {/* Above the calendar, because on a phone the times start below the screen. */}
      {!slot && message && <div className="picker-message">{message}</div>}
      <div className="picker-days stack-large">
        <MonthCalendar
          month={month}
          freeDays={new Set(slotsByDay.keys())}
          selectedDay={day}
          onChangeMonth={setChosenMonth}
          onSelectDay={(newDay) => {
            setChosenDay(newDay);
            setChosenSlot(undefined);
          }}
        />
        <div className="field">
          <label htmlFor="guestTimeZone">Times are shown in</label>
          <TimeZoneSelect
            id="guestTimeZone"
            value={timeZone}
            onChange={changeZone}
            timeZones={timeZones}
          />
        </div>
      </div>

      {slot ? (
        <div className="stack">
          <div className="chosen">
            <Clocks
              startsAt={slot}
              meetingMinutes={meetingMinutes}
              people={[{ name: 'You', timeZone }, ...others]}
            />
            <button type="button" className="button-quiet" onClick={() => setChosenSlot(undefined)}>
              <Icon name="arrow-left" />
              Pick another time
            </button>
          </div>
          {children(slot, timeZone)}
        </div>
      ) : (
        <div className="stack">
          <h2 className="times-day">{formatDay(slotsByDay.get(day)![0], timeZone)}</h2>
          <div className="times">
            {groupByPartOfDay(slotsByDay.get(day)!, timeZone).map(({ name, times }) => (
              <section key={name}>
                <h3>{name}</h3>
                <ul>
                  {times.map((time) => (
                    <li key={time}>
                      <button type="button" onClick={() => setChosenSlot(time)}>
                        {formatTime(time, timeZone)}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Splits a day's times into morning, afternoon and evening, and leaves out empty parts. */
function groupByPartOfDay(slots: string[], timeZone: string) {
  const groups = [
    { name: 'Morning', until: 12 * 60 },
    { name: 'Afternoon', until: 17 * 60 },
    { name: 'Evening', until: 24 * 60 },
  ];
  return groups
    .map(({ name, until }, i) => {
      const from = groups[i - 1]?.until ?? 0;
      const times = slots.filter((slot) => {
        const minute = minuteOfDay(slot, timeZone);
        return minute >= from && minute < until;
      });
      return { name, times };
    })
    .filter(({ times }) => times.length > 0);
}
