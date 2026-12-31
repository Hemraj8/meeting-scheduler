'use client';

import { useTransition } from 'react';
import { cancel } from '@/actions/bookings';

export function CancelButton({ bookingId }: { bookingId: string }) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!window.confirm('Cancel this meeting? The time becomes free for others.')) return;
    startTransition(() => cancel(bookingId));
  }

  return (
    <button type="button" className="button-quiet" onClick={handleClick} disabled={isPending}>
      {isPending ? 'Cancelling…' : 'Cancel meeting'}
    </button>
  );
}
