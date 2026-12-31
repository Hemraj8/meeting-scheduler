'use client';

import { useActionState, useMemo, useState } from 'react';
import { book } from '@/actions/bookings';
import { dayKey, formatDay, formatTime, formatTimeRange } from '@/lib/format';
import { FormMessage } from './form-message';
import { MonthCalendar } from './month-calendar';
import { SubmitButton } from './submit-button';
import { TimeZoneSelect } from './time-zone-select';
import { useBrowserTimeZone } from './use-browser-time-zone';

type Props = {
  slug: string;
  meetingMinutes: number;
  /** Every free start time, as UTC text like "2027-01-04T09:00:00.000Z". */
  slots: string[];
  timeZones: string[];
};

export function BookingForm({ slug, meetingMinutes, slots, timeZones }: Props) {
  const [state, formAction, isPending] = useActionState(book.bind(null, slug), {});

  const browserZone = useBrowserTimeZone();
  const [chosenZone, setChosenZone] = useState<string>();
  const [chosenMonth, setChosenMonth] = useState<string>();
  const [chosenDay, setChosenDay] = useState<string>();
  const [chosenSlot, setChosenSlot] = useState<string>();
  const [guest, setGuest] = useState({ name: '', email: '', note: '' });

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

  if (!timeZone) return <p className="muted">Loading times…</p>;
  if (slots.length === 0) {
    return <p className="message">There are no free times right now. Please check again later.</p>;
  }

  // After a failed booking the server sends new slots without the taken one. This
  // check then brings the guest back to the list of times.
  const slot = chosenSlot && slots.includes(chosenSlot) ? chosenSlot : undefined;
  const day = chosenDay && slotsByDay.has(chosenDay) ? chosenDay : [...slotsByDay.keys()][0];
  const month = chosenMonth ?? day.slice(0, 7);

  function changeZone(zone: string) {
    setChosenZone(zone);
    // The same moment can be on another day in the new zone.
    setChosenDay(slot && dayKey(slot, zone));
    setChosenMonth(undefined);
  }

  return (
    <div className="booking">
      <div className="stack">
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
        <form action={formAction} className="stack">
          <div>
            <h2>{formatDay(slot, timeZone)}</h2>
            <p>{formatTimeRange(slot, endOf(slot, meetingMinutes), timeZone)}</p>
            <button type="button" className="button-quiet" onClick={() => setChosenSlot(undefined)}>
              Change time
            </button>
          </div>
          <div className="field">
            <label htmlFor="name">Your name</label>
            <input
              id="name"
              name="name"
              autoComplete="name"
              required
              maxLength={80}
              autoFocus
              value={guest.name}
              onChange={(e) => setGuest({ ...guest, name: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="email">Your email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={guest.email}
              onChange={(e) => setGuest({ ...guest, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="note">What is it about? (optional)</label>
            <textarea
              id="note"
              name="note"
              rows={3}
              maxLength={1000}
              value={guest.note}
              onChange={(e) => setGuest({ ...guest, note: e.target.value })}
            />
          </div>
          <input type="hidden" name="startsAt" value={slot} />
          <input type="hidden" name="timeZone" value={timeZone} />
          {!state.isTimeTaken && <FormMessage state={state} />}
          <SubmitButton isPending={isPending}>Book this time</SubmitButton>
        </form>
      ) : (
        <div className="stack">
          <h2>{formatDay(slotsByDay.get(day)![0], timeZone)}</h2>
          {state.isTimeTaken && <FormMessage state={state} />}
          <ul className="times">
            {slotsByDay.get(day)!.map((time) => (
              <li key={time}>
                <button type="button" onClick={() => setChosenSlot(time)}>
                  {formatTime(time, timeZone)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const endOf = (slot: string, minutes: number) =>
  new Date(new Date(slot).getTime() + minutes * 60_000);
