import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Icon } from '@/components/icon';
import { MoveForm } from '@/components/move-form';
import { getBooking, getFreeSlotsForHost, minutesOf } from '@/lib/bookings';
import { formatDay, formatTime } from '@/lib/format';
import { cityOf, listTimeZones } from '@/lib/time-zones';

export const metadata: Metadata = { title: 'Move the meeting', robots: { index: false } };

export default async function MovePage({ params }: { params: Promise<{ id: string }> }) {
  const row = await getBooking((await params).id);
  if (!row) notFound();

  const { booking, host } = row;
  if (booking.cancelledAt || booking.startsAt <= new Date()) redirect(`/booking/${booking.id}`);

  const slots = await getFreeSlotsForHost(host, { moving: booking });
  // Without the time it already has: choosing that wouldn't move anything.
  const otherSlots = slots.filter((slot) => slot.getTime() !== booking.startsAt.getTime());

  return (
    <main className="page page-guest">
      <div className="pick">
        <header className="pick-intro">
          <Link href={`/booking/${booking.id}`} className="button-quiet">
            <Icon name="arrow-left" />
            Back
          </Link>
          <h1>Pick a new time</h1>
          <p className="muted">
            {host.meetingTitle}, {host.name} and {booking.guestName}.
          </p>
          <p className="muted">
            Now on {formatDay(booking.startsAt, booking.guestTimeZone)} at{' '}
            {formatTime(booking.startsAt, booking.guestTimeZone)} in {cityOf(booking.guestTimeZone)}.
            It stays there until you confirm.
          </p>
        </header>
        <MoveForm
          bookingId={booking.id}
          meetingMinutes={minutesOf(booking)}
          slots={otherSlots.map((slot) => slot.toISOString())}
          timeZones={listTimeZones()}
          others={[
            { name: host.name, timeZone: host.timeZone },
            { name: booking.guestName, timeZone: booking.guestTimeZone },
          ]}
        />
      </div>
    </main>
  );
}
