'use client';

import { useRef, useTransition } from 'react';
import { cancel } from '@/actions/bookings';

export function CancelButton({ bookingId }: { bookingId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [isPending, startTransition] = useTransition();

  function handleCancel() {
    dialog.current?.close();
    startTransition(() => cancel(bookingId));
  }

  return (
    <>
      <button
        type="button"
        className="button-quiet"
        onClick={() => dialog.current?.showModal()}
        disabled={isPending}
      >
        {isPending ? 'Cancelling…' : 'Cancel meeting'}
      </button>
      {/* The browser's own dialog: Escape closes it and the page behind can't be reached. */}
      <dialog ref={dialog} className="dialog" aria-label="Cancel this meeting?">
        <div className="stack">
          <h2>Cancel this meeting?</h2>
          <p className="muted">The time becomes free for others. This can’t be undone.</p>
          <div className="button-row">
            <button type="button" className="button" onClick={handleCancel}>
              Cancel the meeting
            </button>
            <button type="button" className="button-quiet" onClick={() => dialog.current?.close()}>
              Keep it
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
