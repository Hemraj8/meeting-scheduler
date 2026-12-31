import { and, asc, eq, gt, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, hosts, weeklyHours, type Host } from '@/db/schema';
import { getFreeSlots } from './slots';

export type NewBooking = {
  startsAt: Date;
  guestName: string;
  guestEmail: string;
  guestTimeZone: string;
  note: string;
};

export type BookingResult = { ok: true; bookingId: string } | { ok: false };

export async function getFreeSlotsForHost(host: Host, now = new Date()): Promise<Date[]> {
  const [hours, busy] = await Promise.all([
    db.select().from(weeklyHours).where(eq(weeklyHours.hostId, host.id)),
    db
      .select({ startsAt: bookings.startsAt, endsAt: bookings.endsAt })
      .from(bookings)
      .where(
        and(eq(bookings.hostId, host.id), isNull(bookings.cancelledAt), gt(bookings.endsAt, now)),
      ),
  ]);

  return getFreeSlots({
    hours,
    busy,
    now,
    timeZone: host.timeZone,
    meetingMinutes: host.meetingMinutes,
  });
}

/** Saves a booking, or returns ok: false if that time isn't free. */
export async function createBooking(host: Host, booking: NewBooking): Promise<BookingResult> {
  // The time comes from the guest's browser, so it could be anything, or the page
  // could have been open for an hour. Only accept a time we would offer right now.
  const freeSlots = await getFreeSlotsForHost(host);
  const isOffered = freeSlots.some((slot) => slot.getTime() === booking.startsAt.getTime());
  if (!isOffered) return { ok: false };

  const endsAt = new Date(booking.startsAt.getTime() + host.meetingMinutes * 60_000);

  try {
    return await db.transaction(async (tx) => {
      // Locks the host's row, so guests of the same host save one after another.
      // Without this, inserts for the same time wait on each other (a deadlock), and
      // Postgres needs a second to untangle each one.
      await tx.select({ id: hosts.id }).from(hosts).where(eq(hosts.id, host.id)).for('update');

      const [saved] = await tx
        .insert(bookings)
        .values({ ...booking, hostId: host.id, endsAt })
        .returning({ id: bookings.id });
      return { ok: true, bookingId: saved.id };
    });
  } catch (error) {
    // Another guest can book between the check above and this insert. The database
    // rule catches that.
    if (isOverlapError(error)) return { ok: false };
    throw error;
  }
}

export async function getBooking(id: string) {
  // Postgres throws on an id that isn't a UUID. For us that is just "not found".
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return undefined;

  const [row] = await db
    .select({ booking: bookings, host: hosts })
    .from(bookings)
    .innerJoin(hosts, eq(hosts.id, bookings.hostId))
    .where(eq(bookings.id, id));
  return row;
}

/** Meetings that haven't ended, soonest first. Includes cancelled ones, so the host notices. */
export function getUpcomingBookings(hostId: string) {
  return db
    .select()
    .from(bookings)
    .where(and(eq(bookings.hostId, hostId), gt(bookings.endsAt, new Date())))
    .orderBy(asc(bookings.startsAt));
}

/** Cancels a meeting that hasn't started. The row stays, so the host can still see it. */
export async function cancelBooking(id: string): Promise<void> {
  await db
    .update(bookings)
    .set({ cancelledAt: new Date() })
    .where(
      and(eq(bookings.id, id), isNull(bookings.cancelledAt), gt(bookings.startsAt, new Date())),
    );
}

function isOverlapError(error: unknown): boolean {
  // Drizzle wraps the Postgres error and puts the original in "cause".
  const cause = error instanceof Error ? error.cause : undefined;
  return (cause as { constraint?: string } | undefined)?.constraint === 'bookings_no_overlap';
}
