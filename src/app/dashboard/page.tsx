import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { CancelButton } from '@/components/cancel-button';
import { CopyLink } from '@/components/copy-link';
import { DayStrip } from '@/components/day-strip';
import { HostHeader } from '@/components/host-header';
import type { Booking } from '@/db/schema';
import { getFreeSlotsForHost, getUpcomingBookings } from '@/lib/bookings';
import { dayKey, formatDay, formatDayParts, formatTime } from '@/lib/format';
import { requireHost } from '@/lib/session';
import { cityOf, zoneLabel } from '@/lib/time-zones';

export const metadata: Metadata = { title: 'Meetings' };

export default async function DashboardPage() {
  const host = await requireHost();
  const upcoming = await getUpcomingBookings(host.id);
  const hasFreeTimes = (await getFreeSlotsForHost(host)).length > 0;

  const requestHeaders = await headers();
  const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';
  // Behind a proxy, "host" can be the server's own name. The forwarded one is what the visitor typed.
  const domain = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
  const url = `${protocol}://${domain}/book/${host.slug}`;

  return (
    <div className="page">
      <HostHeader current="dashboard" />
      <main className="stack-large">
        <h1>Meetings</h1>

        <section className="share">
          <div>
            <h2>Your link</h2>
            <p className="muted">
              {host.meetingTitle}, {host.meetingMinutes} minutes.{' '}
              <Link href={`/book/${host.slug}`}>See what guests see</Link>
            </p>
          </div>
          <CopyLink url={url} />
          {(!hasFreeTimes || !host.meetingPlace) && (
            <div className="share-warnings">
              {!hasFreeTimes && (
                <p className="message">
                  Guests see no free times right now. <Link href="/settings">Check your hours</Link>
                </p>
              )}
              {!host.meetingPlace && (
                <p className="message">
                  Guests don’t know where to meet you yet.{' '}
                  <Link href="/settings">Add a video link or address</Link>
                </p>
              )}
            </div>
          )}
        </section>

        <section className="stack">
          <div className="section-head">
            <h2>Coming up</h2>
            {upcoming.length > 0 && (
              <p className="hint">Times are in {zoneLabel(host.timeZone)}</p>
            )}
          </div>
          {upcoming.length === 0 ? (
            <div className="empty">
              <DayStrip free={[{ startMinute: 9 * 60, endMinute: 17 * 60 }]} />
              <h3>Nothing booked yet</h3>
              <p className="muted">Share your link and meetings will show up here.</p>
            </div>
          ) : (
            groupByDay(upcoming, host.timeZone).map((bookings) => (
              <BookingDay key={bookings[0].id} bookings={bookings} timeZone={host.timeZone} />
            ))
          )}
        </section>
      </main>
    </div>
  );
}

function groupByDay(bookings: Booking[], timeZone: string): Booking[][] {
  const days = new Map<string, Booking[]>();
  for (const booking of bookings) {
    const day = dayKey(booking.startsAt, timeZone);
    days.set(day, [...(days.get(day) ?? []), booking]);
  }
  return [...days.values()];
}

function BookingDay({ bookings, timeZone }: { bookings: Booking[]; timeZone: string }) {
  const { weekday, number, month } = formatDayParts(bookings[0].startsAt, timeZone);
  return (
    <div className="booking-day">
      <h3 className="booking-date">
        {weekday} <strong>{number}</strong> {month}
      </h3>
      <ul className="booking-rows">
        {bookings.map((booking) => (
          <BookingRow key={booking.id} booking={booking} timeZone={timeZone} />
        ))}
      </ul>
    </div>
  );
}

function BookingRow({ booking, timeZone }: { booking: Booking; timeZone: string }) {
  const isCancelled = booking.cancelledAt !== null;
  return (
    <li className={isCancelled ? 'booking-row is-cancelled' : 'booking-row'}>
      <p className="booking-time">
        {formatTime(booking.startsAt, timeZone)}
        <span>until {formatTime(booking.endsAt, timeZone)}</span>
      </p>
      <div>
        <Link href={`/booking/${booking.id}`} className="booking-guest">
          {booking.guestName}
        </Link>
        <p className="hint">
          {booking.guestEmail}, {formatTime(booking.startsAt, booking.guestTimeZone)} in{' '}
          {cityOf(booking.guestTimeZone)}
        </p>
        {booking.note && <p className="note">{booking.note}</p>}
      </div>
      {isCancelled ? (
        <span className="tag">Cancelled</span>
      ) : (
        <CancelButton
          bookingId={booking.id}
          meeting={`${booking.guestName}, ${formatDay(booking.startsAt, timeZone)} at ${formatTime(booking.startsAt, timeZone)}`}
        />
      )}
    </li>
  );
}
