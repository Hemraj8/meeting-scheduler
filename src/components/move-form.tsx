'use client';

import { useActionState } from 'react';
import { move } from '@/actions/bookings';
import { FormMessage } from './form-message';
import { SubmitButton } from './submit-button';
import { TimePicker } from './time-picker';

type Props = {
  bookingId: string;
  meetingMinutes: number;
  slots: string[];
  timeZones: string[];
};

export function MoveForm({ bookingId, ...pickerProps }: Props) {
  const [state, formAction, isPending] = useActionState(move.bind(null, bookingId), {});

  return (
    <TimePicker {...pickerProps} message={<FormMessage state={state} />}>
      {(slot) => (
        <form action={formAction}>
          <input type="hidden" name="startsAt" value={slot} />
          <SubmitButton isPending={isPending}>Move the meeting here</SubmitButton>
        </form>
      )}
    </TimePicker>
  );
}
