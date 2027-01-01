import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BackToMeetings } from '@/components/back-to-meetings';
import { CancelButton } from '@/components/cancel-button';
import { Clocks } from '@/components/clocks';
import { Confetti } from '@/components/confetti';
import { Icon } from '@/components/icon';
import { getBooking, minutesOf } from '@/lib/bookings';
import { formatDay, formatTime } from '@/lib/format';
import { cityOf } from '@/lib/time-zones';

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
  // Guests come back to this page later. Only the first visit is a reason to celebrate.
  const isNew = !isCancelled && now.getTime() - booking.createdAt.getTime() < 60_000;
  let status = 'The meeting is booked';
  if (isOver) status = 'This meeting is over';
  if (isCancelled) status = 'This meeting is cancelled';

  let pageClass = 'page page-narrow page-guest stack-large';
  if (isOver) pageClass += ' is-over';
  if (isCancelled) pageClass += ' is-cancelled';

  return (
    <main className={pageClass}>
      <BackToMeetings hostId={host.id} />
      <header className="booking-status">
        <span className="badge">
          {isNew && <Confetti />}
          <Icon name={isCancelled ? 'x' : 'check'} />
        </span>
        <div>
          <h1>{status}</h1>
          <p className="muted">{host.meetingTitle}</p>
        </div>
      </header>

      <div className="card booking-card">
        <Clocks
          startsAt={booking.startsAt}
          meetingMinutes={minutesOf(booking)}
          people={[
            { name: booking.guestName, timeZone: booking.guestTimeZone },
            { name: host.name, timeZone: host.timeZone },
          ]}
        />
        <dl className="details">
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
      </div>

      {isCancelled || isOver ? (
        <Link href={`/book/${host.slug}`} className="button">
          {isCancelled ? 'Pick another time' : 'Book again'}
        </Link>
      ) : (
        <div className="stack">
          <div className="button-row booking-actions">
            <a href={`/booking/${booking.id}/calendar.ics`} className="button">
              <Icon name="calendar-plus" />
              Add to calendar
            </a>
            {!hasStarted && (
              <>
                <Link href={`/booking/${booking.id}/move`} className="button-quiet">
                  Change time
                </Link>
                <CancelButton
                  bookingId={booking.id}
                  meeting={`${host.meetingTitle}, ${formatDay(booking.startsAt, booking.guestTimeZone)} at ${formatTime(booking.startsAt, booking.guestTimeZone)} in ${cityOf(booking.guestTimeZone)}`}
                />
              </>
            )}
          </div>
          <p className="hint">
            We don’t send emails yet. Save this page’s address to come back to the details, or to
            move or cancel the meeting.
          </p>
        </div>
      )}
    </main>
  );
}

function Where({ place, hostName }: { place: string; hostName: string }) {
  if (!place) return `${hostName} will tell you.`;
  // Only http(s) becomes a link. The host types this text, and an address such as
  // "javascript:..." would run code in the guest's browser.
  if (/^https?:\/\/\S+$/i.test(place)) return <a href={place}>{place}</a>;
  return place;
}
