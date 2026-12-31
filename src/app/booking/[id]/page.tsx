import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CancelButton } from '@/components/cancel-button';
import { getBooking } from '@/lib/bookings';
import { formatDay, formatTimeRange } from '@/lib/format';
import { zoneLabel } from '@/lib/time-zones';

// Anyone with this address can cancel the meeting, so keep it out of search engines.
export const metadata: Metadata = { title: 'Your meeting', robots: { index: false } };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const row = await getBooking((await params).id);
  if (!row) notFound();

  const { booking, host } = row;
  const isCancelled = booking.cancelledAt !== null;
  const now = new Date();
  const hasStarted = booking.startsAt <= now;
  const isOver = booking.endsAt <= now;
  const isSameZone = booking.guestTimeZone === host.timeZone;

  return (
    <main className="page page-narrow stack-large">
      <h1>
        {isCancelled && 'This meeting is cancelled'}
        {!isCancelled && (isOver ? 'This meeting is over' : 'The meeting is booked')}
      </h1>

      <dl className={isCancelled ? 'card details is-cancelled' : 'card details'}>
        <div>
          <dt>What</dt>
          <dd>
            {host.meetingTitle}
            <p className="muted">
              {host.name} and {booking.guestName}
            </p>
          </dd>
        </div>
        <div>
          <dt>When</dt>
          <dd>
            <When booking={booking} timeZone={booking.guestTimeZone} />
            {!isSameZone && <When booking={booking} timeZone={host.timeZone} />}
          </dd>
        </div>
        <div>
          <dt>Where</dt>
          <dd>
            <Where place={host.meetingPlace} hostName={host.name} />
          </dd>
        </div>
        {booking.note && (
          <div>
            <dt>Note</dt>
            <dd className="note">{booking.note}</dd>
          </div>
        )}
      </dl>

      {isCancelled || isOver ? (
        <Link href={`/book/${host.slug}`} className="button">
          {isCancelled ? 'Pick another time' : 'Book again'}
        </Link>
      ) : (
        <>
          <div className="button-row">
            <a href={`/booking/${booking.id}/calendar.ics`} className="button">
              Add to calendar
            </a>
            {!hasStarted && (
              <>
                <Link href={`/booking/${booking.id}/move`} className="button-quiet">
                  Change time
                </Link>
                <CancelButton bookingId={booking.id} />
              </>
            )}
          </div>
          <p className="muted">
            We don’t send emails yet. Save this page’s address to come back to the details, or to move or
            cancel the meeting.
          </p>
        </>
      )}
    </main>
  );
}

function When({
  booking,
  timeZone,
}: {
  booking: { startsAt: Date; endsAt: Date };
  timeZone: string;
}) {
  return (
    <div className="when">
      <p>
        {formatDay(booking.startsAt, timeZone)},{' '}
        {formatTimeRange(booking.startsAt, booking.endsAt, timeZone)}
      </p>
      <p className="muted">{zoneLabel(timeZone)}</p>
    </div>
  );
}

function Where({ place, hostName }: { place: string; hostName: string }) {
  if (!place) return `${hostName} will tell you.`;
  // Only http(s) becomes a link. The host types this text, and an address such as
  // "javascript:..." would run code in the guest's browser.
  if (/^https?:\/\/\S+$/i.test(place)) return <a href={place}>{place}</a>;
  return place;
}
