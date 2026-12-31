import { getBooking } from '@/lib/bookings';
import { buildIcs } from '@/lib/ics';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const row = await getBooking((await params).id);
  if (!row || row.booking.cancelledAt) return new Response('Not found', { status: 404 });

  const { booking, host } = row;
  const file = buildIcs({
    ...booking,
    title: `${host.meetingTitle} (${host.name} and ${booking.guestName})`,
    place: host.meetingPlace,
    description: booking.note,
    updatedAt: new Date(),
  });

  return new Response(file, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="meeting.ics"',
    },
  });
}
