import { and, asc, eq, gt, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, daysOff, hosts, weeklyHours, type Host } from '@/db/schema';
import { getFreeSlots } from './slots';

export type NewBooking = {
  startsAt: Date;
  guestName: string;
  guestEmail: string;
  guestTimeZone: string;
  note: string;
};

export type BookingResult = { ok: true; bookingId: string } | { ok: false };

// Either the normal connection or an open transaction.
type Connection = Pick<typeof db, 'select'>;

export async function getFreeSlotsForHost(host: Host, connection: Connection = db): Promise<Date[]> {
  const now = new Date();
  // Bookings that ended a moment ago still count, because of the gap after them.
  const gapAgo = new Date(now.getTime() - host.gapMinutes * 60_000);

  const hours = await connection.select().from(weeklyHours).where(eq(weeklyHours.hostId, host.id));
  const off = await connection.select().from(daysOff).where(eq(daysOff.hostId, host.id));
  const busy = await connection
    .select({ startsAt: bookings.startsAt, endsAt: bookings.endsAt })
    .from(bookings)
    .where(
      and(eq(bookings.hostId, host.id), isNull(bookings.cancelledAt), gt(bookings.endsAt, gapAgo)),
    );

  return getFreeSlots({
    hours,
    daysOff: off,
    busy,
    now,
    timeZone: host.timeZone,
    meetingMinutes: host.meetingMinutes,
    gapMinutes: host.gapMinutes,
  });
}

/** Saves a booking, or returns ok: false if that time isn't free. */
export async function createBooking(hostId: string, booking: NewBooking): Promise<BookingResult> {
  try {
    return await db.transaction(async (tx) => {
      const host = await lockHost(tx, hostId);

      // The time comes from the guest's browser, so it could be anything, or the page
      // could have been open for an hour. Only accept a time we would offer right now.
      const freeSlots = await getFreeSlotsForHost(host, tx);
      if (!includesTime(freeSlots, booking.startsAt)) return { ok: false };

      const [saved] = await tx
        .insert(bookings)
        .values({ ...booking, hostId, endsAt: endOfMeeting(host, booking.startsAt) })
        .returning({ id: bookings.id });
      return { ok: true, bookingId: saved.id };
    });
  } catch (error) {
    // The lock should make this impossible. The database rule is the safety net, in
    // case other code ever saves a booking without the lock.
    if (isOverlapError(error)) return { ok: false };
    throw error;
  }
}

/**
 * Locks the host's row until the transaction ends, so changes to one host's bookings
 * happen one after another. Nobody can take the time between our check and our save.
 *
 * Without it, inserts for the same time also wait on each other (a deadlock), and
 * Postgres needs a second to untangle each one.
 */
async function lockHost(tx: Connection, hostId: string): Promise<Host> {
  const [host] = await tx.select().from(hosts).where(eq(hosts.id, hostId)).for('update');
  if (!host) throw new Error(`Host ${hostId} doesn't exist`);
  return host;
}

const includesTime = (slots: Date[], time: Date) =>
  slots.some((slot) => slot.getTime() === time.getTime());

const endOfMeeting = (host: Host, startsAt: Date) =>
  new Date(startsAt.getTime() + host.meetingMinutes * 60_000);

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
