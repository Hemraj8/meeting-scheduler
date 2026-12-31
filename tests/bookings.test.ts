import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db';
import { bookings, hosts, weeklyHours, type Host } from '@/db/schema';
import { cancelBooking, createBooking, getFreeSlotsForHost, moveBooking } from '@/lib/bookings';

// These tests use the real database, because the rule they check lives there.
// They only touch a host they create, and delete it at the end.
let host: Host;

const guest = {
  guestName: 'Test Guest',
  guestEmail: 'guest@example.com',
  guestTimeZone: 'America/Los_Angeles',
  note: '',
};

beforeAll(async () => {
  const unique = `test-${crypto.randomUUID()}`;
  [host] = await db
    .insert(hosts)
    .values({
      name: 'Test Host',
      email: `${unique}@example.com`,
      passwordHash: 'not-used',
      slug: unique,
      timeZone: 'Asia/Kolkata',
      meetingTitle: 'Test meeting',
    })
    .returning();

  // Free all day, every day, so the tests pass whenever they run.
  await db.insert(weeklyHours).values(
    [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
      hostId: host.id,
      weekday,
      startMinute: 0,
      endMinute: 1440,
    })),
  );
});

beforeEach(() => db.delete(bookings).where(eq(bookings.hostId, host.id)));
afterAll(() => db.delete(hosts).where(eq(hosts.id, host.id)));

describe('createBooking', () => {
  it('books a free slot and stops offering it', async () => {
    const [startsAt] = await getFreeSlotsForHost(host);
    expect(await createBooking(host.id, { ...guest, startsAt })).toMatchObject({ ok: true });

    const after = await getFreeSlotsForHost(host);
    expect(after).not.toContainEqual(startsAt);
  });

  it('gives a slot to exactly one of 20 guests who book at the same moment', async () => {
    const [startsAt] = await getFreeSlotsForHost(host);
    const results = await Promise.all(
      Array.from({ length: 20 }, () => createBooking(host.id, { ...guest, startsAt })),
    );
    expect(results.filter((result) => result.ok)).toHaveLength(1);
  });

  it('keeps the gap when two guests book neighbouring slots at the same moment', async () => {
    await db.update(hosts).set({ gapMinutes: 10 }).where(eq(hosts.id, host.id));
    const [first, second] = await getFreeSlotsForHost(host);
    const results = await Promise.all(
      [first, second].map((startsAt) => createBooking(host.id, { ...guest, startsAt })),
    );
    await db.update(hosts).set({ gapMinutes: 0 }).where(eq(hosts.id, host.id));
    // The two don't overlap, so the database rule alone would let both in.
    expect(results.filter((result) => result.ok)).toHaveLength(1);
  });

  it('refuses a time the host never offered', async () => {
    const [first] = await getFreeSlotsForHost(host);
    const startsAt = new Date(first.getTime() + 7 * 60_000);
    expect(await createBooking(host.id, { ...guest, startsAt })).toEqual({ ok: false });
  });

  it('refuses a time in the past', async () => {
    const startsAt = new Date('2020-01-06T09:00:00Z');
    expect(await createBooking(host.id, { ...guest, startsAt })).toEqual({ ok: false });
  });

  it('frees the slot again after a cancellation', async () => {
    const [startsAt] = await getFreeSlotsForHost(host);
    const first = await createBooking(host.id, { ...guest, startsAt });
    if (!first.ok) throw new Error('The first booking should have worked');

    await cancelBooking(first.bookingId);
    expect(await createBooking(host.id, { ...guest, startsAt })).toMatchObject({ ok: true });
  });
});

describe('moveBooking', () => {
  async function bookFirstFreeSlot() {
    const [startsAt] = await getFreeSlotsForHost(host);
    const result = await createBooking(host.id, { ...guest, startsAt });
    if (!result.ok) throw new Error('The booking should have worked');
    return { id: result.bookingId, startsAt };
  }

  it('moves the meeting, keeps its id and frees the old time', async () => {
    const { id, startsAt } = await bookFirstFreeSlot();
    const [next] = await getFreeSlotsForHost(host);

    expect(await moveBooking(id, next)).toEqual({ ok: true, bookingId: id });
    const free = await getFreeSlotsForHost(host);
    expect(free).toContainEqual(startsAt);
    expect(free).not.toContainEqual(next);
  });

  it("refuses a time that is somebody else's", async () => {
    const mine = await bookFirstFreeSlot();
    const theirs = await bookFirstFreeSlot();
    expect(await moveBooking(mine.id, theirs.startsAt)).toEqual({ ok: false });
  });

  it('lets only one of two meetings move to the same time', async () => {
    const first = await bookFirstFreeSlot();
    const second = await bookFirstFreeSlot();
    const [target] = await getFreeSlotsForHost(host);
    const results = await Promise.all([first, second].map(({ id }) => moveBooking(id, target)));
    expect(results.filter((result) => result.ok)).toHaveLength(1);
  });

  it('keeps the length it was booked with, also after the host changes it', async () => {
    const { id } = await bookFirstFreeSlot();
    await db.update(hosts).set({ meetingMinutes: 60 }).where(eq(hosts.id, host.id));
    const [next] = await getFreeSlotsForHost({ ...host, meetingMinutes: 60 });

    expect(await moveBooking(id, next)).toEqual({ ok: true, bookingId: id });
    await db.update(hosts).set({ meetingMinutes: 30 }).where(eq(hosts.id, host.id));
    const [moved] = await db.select().from(bookings).where(eq(bookings.id, id));
    expect(moved.endsAt.getTime() - moved.startsAt.getTime()).toBe(30 * 60_000);
  });

  it('offers times that fit the length it was booked with', async () => {
    const { id } = await bookFirstFreeSlot();
    const [moving] = await db.select().from(bookings).where(eq(bookings.id, id));
    const slots = await getFreeSlotsForHost({ ...host, meetingMinutes: 60 }, { moving });
    // Half past only exists for a 30-minute meeting. One of 60 minutes starts on the hour.
    // (The host is in India, so their half past is a full hour in UTC.)
    expect(slots.some((slot) => slot.getUTCMinutes() === 0)).toBe(true);
  });

  it('refuses to move or cancel a meeting that has started', async () => {
    const [{ id }] = await db
      .insert(bookings)
      .values({
        ...guest,
        hostId: host.id,
        startsAt: new Date(Date.now() - 10 * 60_000),
        endsAt: new Date(Date.now() + 20 * 60_000),
      })
      .returning();
    const [next] = await getFreeSlotsForHost(host);

    expect(await moveBooking(id, next)).toEqual({ ok: false });
    await cancelBooking(id);
    const [unchanged] = await db.select().from(bookings).where(eq(bookings.id, id));
    expect(unchanged.cancelledAt).toBeNull();
  });

  it('refuses to move a cancelled meeting', async () => {
    const { id } = await bookFirstFreeSlot();
    const [next] = await getFreeSlotsForHost(host);
    await cancelBooking(id);
    expect(await moveBooking(id, next)).toEqual({ ok: false });
  });
});

describe('the database rule', () => {
  const insert = (start: string, end: string) =>
    db.insert(bookings).values({
      ...guest,
      hostId: host.id,
      startsAt: new Date(start),
      endsAt: new Date(end),
    });

  it('refuses a partial overlap, even when the app code is skipped', async () => {
    await insert('2030-01-07T10:00:00Z', '2030-01-07T10:30:00Z');
    await expect(insert('2030-01-07T10:15:00Z', '2030-01-07T10:45:00Z')).rejects.toMatchObject({
      cause: { constraint: 'bookings_no_overlap' },
    });
  });

  it('allows back-to-back meetings', async () => {
    await insert('2030-01-07T10:00:00Z', '2030-01-07T10:30:00Z');
    await insert('2030-01-07T10:30:00Z', '2030-01-07T11:00:00Z');
  });
});
