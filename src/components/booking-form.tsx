'use client';

import { useActionState, useState } from 'react';
import { book } from '@/actions/bookings';
import type { Person } from './clocks';
import { FormMessage } from './form-message';
import { SubmitButton } from './submit-button';
import { TimePicker } from './time-picker';

type Props = {
  slug: string;
  meetingMinutes: number;
  slots: string[];
  timeZones: string[];
  others: Person[];
};

export function BookingForm({ slug, ...pickerProps }: Props) {
  const [state, formAction, isPending] = useActionState(book.bind(null, slug), {});
  // Lives here and not in the form, so nothing is lost when a time turns out to be taken.
  const [guest, setGuest] = useState({ name: '', email: '', note: '' });

  return (
    <TimePicker {...pickerProps} message={state.isTimeTaken && <FormMessage state={state} />}>
      {(slot, timeZone) => (
        <form action={formAction} className="stack">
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
              rows={2}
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
      )}
    </TimePicker>
  );
}
