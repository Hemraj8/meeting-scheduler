'use client';

import { useRef, useTransition } from 'react';
import { cancel } from '@/actions/bookings';

type Props = {
  bookingId: string;
  /** Names the meeting in the question, like "Sara Lind, Monday 4 January at 11:30 AM". */
  meeting: string;
};

export function CancelButton({ bookingId, meeting }: Props) {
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
        className="button-quiet is-danger"
        onClick={() => dialog.current?.showModal()}
        disabled={isPending}
      >
        {isPending ? 'Cancelling…' : 'Cancel meeting'}
      </button>
      {/* The browser's own dialog: Escape closes it and the page behind can't be reached. */}
      <dialog ref={dialog} className="dialog" aria-label="Cancel this meeting?">
        <div className="stack">
          <h2>Cancel this meeting?</h2>
          <p>
            <strong>{meeting}</strong>
          </p>
          <p className="muted">
            The time becomes free for others, and this can’t be undone. We don’t send emails yet, so
            let the other person know.
          </p>
          <div className="button-row">
            {/* First, because the browser focuses the first button and Enter should be safe. */}
            <button type="button" className="button-quiet" onClick={() => dialog.current?.close()}>
              Keep it
            </button>
            <button type="button" className="button is-danger" onClick={handleCancel}>
              Cancel the meeting
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
