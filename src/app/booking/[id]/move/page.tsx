import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { MoveForm } from '@/components/move-form';
import { getBooking, getFreeSlotsForHost } from '@/lib/bookings';
import { listTimeZones } from '@/lib/time-zones';

export const metadata: Metadata = { title: 'Move the meeting', robots: { index: false } };

export default async function MovePage({ params }: { params: Promise<{ id: string }> }) {
  const row = await getBooking((await params).id);
  if (!row) notFound();

  const { booking, host } = row;
  if (booking.cancelledAt || booking.startsAt <= new Date()) redirect(`/booking/${booking.id}`);

  const slots = await getFreeSlotsForHost(host, { movingBookingId: booking.id });
  // Without the time it already has: choosing that wouldn't move anything.
  const otherSlots = slots.filter((slot) => slot.getTime() !== booking.startsAt.getTime());

  return (
    <main className="page stack-large">
      <header>
        <p className="muted">
          {host.name} and {booking.guestName}
        </p>
        <h1>Pick a new time</h1>
        <p className="muted">
          The meeting keeps its current time until you confirm.{' '}
          <Link href={`/booking/${booking.id}`}>Go back</Link>
        </p>
      </header>
      <MoveForm
        bookingId={booking.id}
        meetingMinutes={host.meetingMinutes}
        slots={otherSlots.map((slot) => slot.toISOString())}
        timeZones={listTimeZones()}
      />
    </main>
  );
}
