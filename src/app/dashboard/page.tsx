import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { CancelButton } from '@/components/cancel-button';
import { CopyLink } from '@/components/copy-link';
import { HostHeader } from '@/components/host-header';
import type { Booking } from '@/db/schema';
import { getFreeSlotsForHost, getUpcomingBookings } from '@/lib/bookings';
import { dayKey, formatDay, formatTimeRange } from '@/lib/format';
import { requireHost } from '@/lib/session';
import { zoneLabel } from '@/lib/time-zones';

export const metadata: Metadata = { title: 'Meetings' };

export default async function DashboardPage() {
  const host = await requireHost();
  const upcoming = await getUpcomingBookings(host.id);
  const freeSlots = await getFreeSlotsForHost(host);

  const requestHeaders = await headers();
  const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';
  const url = `${protocol}://${requestHeaders.get('host')}/book/${host.slug}`;

  return (
    <div className="page">
      <HostHeader current="dashboard" />
      <main className="stack-large">
        <h1>Meetings</h1>

        <section className="card stack">
          <h2>Your link</h2>
          <CopyLink url={url} />
          <p className="muted">
            {host.meetingTitle}, {host.meetingMinutes} minutes.{' '}
            <Link href={`/book/${host.slug}`}>See what guests see</Link>
          </p>
          {freeSlots.length === 0 && (
            <p className="message">
              Guests see no free times right now. <Link href="/settings">Check your hours</Link>
            </p>
          )}
          {!host.meetingPlace && (
            <p className="message">
              Guests don’t know where to meet you yet. <Link href="/settings">Add a video link or address</Link>
            </p>
          )}
        </section>

        <section className="stack">
          <h2>Coming up</h2>
          {upcoming.length === 0 ? (
            <p className="muted">Nothing booked yet. Share your link and meetings will show up here.</p>
          ) : (
            <>
              <p className="muted">Times are in {zoneLabel(host.timeZone)}.</p>
              <BookingList bookings={upcoming} timeZone={host.timeZone} />
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function BookingList({ bookings, timeZone }: { bookings: Booking[]; timeZone: string }) {
  return (
    <ul className="booking-list">
      {bookings.map((booking, i) => {
        const isNewDay =
          i === 0 ||
          dayKey(booking.startsAt, timeZone) !== dayKey(bookings[i - 1].startsAt, timeZone);
        return (
          <li key={booking.id} className={booking.cancelledAt ? 'is-cancelled' : undefined}>
            {isNewDay && <h3>{formatDay(booking.startsAt, timeZone)}</h3>}
            <div className="booking-row">
              <span className="booking-time">
                {formatTimeRange(booking.startsAt, booking.endsAt, timeZone)}
              </span>
              <div>
                <Link href={`/booking/${booking.id}`}>{booking.guestName}</Link>
                <p className="muted">
                  {booking.guestEmail}, in {zoneLabel(booking.guestTimeZone)}
                </p>
                {booking.note && <p className="note">{booking.note}</p>}
              </div>
              {booking.cancelledAt ? (
                <span className="tag">Cancelled</span>
              ) : (
                <CancelButton bookingId={booking.id} />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
