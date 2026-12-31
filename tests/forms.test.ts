import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { logIn, logOut, signUp } from '@/actions/auth';
import { book, cancel, move } from '@/actions/bookings';
import { addDaysOff, removeDaysOff } from '@/actions/days-off';
import { saveSettings } from '@/actions/settings';
import { db } from '@/db';
import { bookings, daysOff, hosts, sessions, weeklyHours, type Host } from '@/db/schema';
import { getFreeSlotsForHost } from '@/lib/bookings';
import { getSignedInHost } from '@/lib/session';

// Outside of Next there is no browser and no page to go to. These stand in for them:
// a jar that keeps cookies, and a redirect that we can look at.
const { cookieJar } = vi.hoisted(() => ({ cookieJar: new Map<string, string>() }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { value: cookieJar.get(name) } : undefined),
    set: (name: string, value: string) => cookieJar.set(name, value),
    delete: (name: string) => cookieJar.delete(name),
  }),
}));
vi.mock('next/cache', () => ({ refresh: () => {} }));
vi.mock('next/navigation', () => ({
  // The real one also throws, so no code after it runs.
  redirect: (path: string) => {
    throw new Error(`redirect to ${path}`);
  },
}));

const EMAILS = ['forms-a@example.com', 'forms-b@example.com'];
const PASSWORD = 'correct horse';

function formOf(fields: Record<string, string>): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
}

const signUpFields = { name: 'Zoë Test', email: EMAILS[0], password: PASSWORD, timeZone: 'Asia/Tokyo' };
const deleteTestHosts = () => db.delete(hosts).where(inArray(hosts.email, EMAILS));

async function findHost(email: string): Promise<Host> {
  const [host] = await db.select().from(hosts).where(eq(hosts.email, email));
  return host;
}

async function signInAs(email: string) {
  await expect(logIn({}, formOf({ email, password: PASSWORD }))).rejects.toThrow('/dashboard');
}

let hostA: Host;
let hostB: Host;

beforeAll(async () => {
  await deleteTestHosts();
  for (const [i, email] of EMAILS.entries()) {
    const fields = { ...signUpFields, email, name: i === 0 ? 'Zoë Test' : '日本' };
    await expect(signUp({}, formOf(fields))).rejects.toThrow('redirect to /dashboard');
  }
  hostA = await findHost(EMAILS[0]);
  hostB = await findHost(EMAILS[1]);
});
afterAll(deleteTestHosts);
beforeEach(() => cookieJar.clear());

describe('signing up', () => {
  it('creates a host with a readable link and working hours', async () => {
    expect(hostA).toMatchObject({ name: 'Zoë Test', timeZone: 'Asia/Tokyo' });
    expect(hostA.slug).toMatch(/^zoe-test-[0-9a-f]{6}$/);
    expect(hostB.slug).toMatch(/^meet-[0-9a-f]{6}$/); // nothing to keep from "日本"
    expect(await getFreeSlotsForHost(hostA)).not.toHaveLength(0);
  });

  it('never stores the password itself', () => {
    expect(hostA.passwordHash).not.toContain(PASSWORD);
    expect(hostA.passwordHash).not.toBe(hostB.passwordHash); // same password, other salt
  });

  it.each([
    [{ name: '   ' }, /name/],
    [{ name: 'x'.repeat(81) }, /name/],
    [{ email: 'not an email' }, /email/],
    [{ password: 'short' }, /at least 8/],
    [{ password: 'x'.repeat(201) }, /at most 200/],
    [{ email: EMAILS[0].toUpperCase() }, /already has an account/],
  ])('refuses %o', async (change, message) => {
    const state = await signUp({}, formOf({ ...signUpFields, ...change }));
    expect(state.error).toMatch(message);
    expect(cookieJar.size).toBe(0);
  });
});

describe('signing in and out', () => {
  it('knows the host until they sign out', async () => {
    await signInAs(` ${EMAILS[0].toUpperCase()} `);
    expect(await getSignedInHost()).toMatchObject({ id: hostA.id });

    const oldCookie = cookieJar.get('session')!;
    await expect(logOut()).rejects.toThrow('redirect to /');
    cookieJar.set('session', oldCookie); // a copy of the cookie is worth nothing now
    expect(await getSignedInHost()).toBeUndefined();
  });

  it('says the same for a wrong password and an unknown email', async () => {
    const wrong = await logIn({}, formOf({ email: EMAILS[0], password: 'wrong' }));
    const unknown = await logIn({}, formOf({ email: 'nobody@example.com', password: PASSWORD }));
    expect(wrong.error).toBeTruthy();
    expect(unknown).toEqual(wrong);
  });

  it('refuses a made-up cookie and an expired session', async () => {
    cookieJar.set('session', 'made-up');
    expect(await getSignedInHost()).toBeUndefined();

    await signInAs(EMAILS[0]);
    await db.update(sessions).set({ expiresAt: new Date(0) }).where(eq(sessions.hostId, hostA.id));
    expect(await getSignedInHost()).toBeUndefined();
  });
});

describe('saving the settings', () => {
  const settings = {
    meetingTitle: 'Coffee',
    meetingPlace: 'Room 4',
    meetingMinutes: '45',
    gapMinutes: '10',
    timeZone: 'Europe/Paris',
    hours: JSON.stringify([{ weekday: 2, startMinute: 600, endMinute: 720 }]),
  };

  it('saves everything, and only for the host who is signed in', async () => {
    await signInAs(EMAILS[0]);
    expect((await saveSettings({}, formOf(settings))).success).toBeTruthy();

    expect(await findHost(EMAILS[0])).toMatchObject({ meetingTitle: 'Coffee', meetingMinutes: 45 });
    const hours = await db.select().from(weeklyHours).where(eq(weeklyHours.hostId, hostA.id));
    expect(hours).toMatchObject([{ weekday: 2, startMinute: 600, endMinute: 720 }]);
    expect(await findHost(EMAILS[1])).toEqual(hostB);
  });

  it.each([
    [{ meetingTitle: '' }, /title/],
    [{ meetingTitle: 'x'.repeat(101) }, /title/],
    [{ meetingPlace: 'x'.repeat(301) }, /place/],
    [{ meetingMinutes: '7' }, /length/],
    [{ gapMinutes: '-5' }, /gap/],
    [{ timeZone: 'Mars/Base' }, /time zone/],
    [{ hours: 'nonsense' }, /hours/],
    [{ hours: '[{"weekday":1,"startMinute":600,"endMinute":600}]' }, /Monday/],
  ])('refuses %o and changes nothing', async (change, message) => {
    await signInAs(EMAILS[1]);
    const state = await saveSettings({}, formOf({ ...settings, ...change }));
    expect(state.error).toMatch(message);
    expect(await findHost(EMAILS[1])).toEqual(hostB);
  });

  it('sends visitors who are not signed in to the sign-in page', async () => {
    await expect(saveSettings({}, formOf(settings))).rejects.toThrow('redirect to /login');
    await expect(addDaysOff({}, formOf({ firstDay: '2030-01-01' }))).rejects.toThrow('/login');
  });
});

describe('days off', () => {
  const daysOffOf = (host: Host) => db.select().from(daysOff).where(eq(daysOff.hostId, host.id));

  it("blocks days, and only their own host can remove them", async () => {
    await signInAs(EMAILS[0]);
    expect((await addDaysOff({}, formOf({ firstDay: '2030-01-01' }))).success).toBeTruthy();
    const [saved] = await daysOffOf(hostA);
    expect(saved).toMatchObject({ firstDay: '2030-01-01', lastDay: '2030-01-01' });

    await signInAs(EMAILS[1]);
    await removeDaysOff(saved.id);
    expect(await daysOffOf(hostA)).toHaveLength(1);

    await signInAs(EMAILS[0]);
    await removeDaysOff(saved.id);
    expect(await daysOffOf(hostA)).toHaveLength(0);
    await expect(removeDaysOff('not-an-id')).resolves.toBeUndefined();
  });

  it.each([
    [{ firstDay: '' }, /Choose a date/],
    [{ firstDay: '2030-02-30' }, /Choose a date/],
    [{ firstDay: '2030-01-02', lastDay: '2030-01-01' }, /after the first day/],
    [{ firstDay: '2020-01-01' }, /in the past/],
  ])('refuses %o', async (dates, message) => {
    await signInAs(EMAILS[0]);
    expect((await addDaysOff({}, formOf(dates))).error).toMatch(message);
  });
});

describe('booking, moving and cancelling as a guest', () => {
  const guest = { name: 'Ana', email: 'Ana@Example.com', timeZone: 'America/Lima', note: 'Hi' };
  const freeTime = async () => (await getFreeSlotsForHost(hostB))[0].toISOString();

  it('books, moves and cancels without an account', async () => {
    const booking = book(hostB.slug, {}, formOf({ ...guest, startsAt: await freeTime() }));
    await expect(booking).rejects.toThrow('redirect to /booking/');
    const find = () => db.select().from(bookings).where(eq(bookings.hostId, hostB.id));
    const [saved] = await find();
    expect(saved).toMatchObject({ guestName: 'Ana', guestEmail: 'ana@example.com', note: 'Hi' });

    const newTime = await freeTime();
    const moving = move(saved.id, {}, formOf({ startsAt: newTime }));
    await expect(moving).rejects.toThrow(`redirect to /booking/${saved.id}`);
    expect((await find())[0].startsAt.toISOString()).toBe(newTime);

    await cancel(saved.id);
    expect((await find())[0].cancelledAt).not.toBeNull();
    expect((await move(saved.id, {}, formOf({ startsAt: await freeTime() }))).error).toBeTruthy();
  });

  it.each([
    [{ name: '' }, /name/],
    [{ name: '\0' }, /name/], // Postgres can't store this character
    [{ email: 'ana@' }, /email/],
    [{ note: 'x'.repeat(1001) }, /note/],
    [{ timeZone: 'Nowhere' }, /time zone/],
    [{ startsAt: 'tomorrow' }, /no longer free/],
    [{ startsAt: '' }, /no longer free/],
  ])('refuses %o', async (change, message) => {
    const form = formOf({ ...guest, startsAt: await freeTime(), ...change });
    expect((await book(hostB.slug, {}, form)).error).toMatch(message);
  });

  it('refuses a link that does not exist and a booking that does not exist', async () => {
    const form = formOf({ ...guest, startsAt: await freeTime() });
    expect((await book('no-such-link', {}, form)).error).toMatch(/link/);
    expect((await move('not-an-id', {}, form)).error).toBeTruthy();
    await expect(cancel('not-an-id')).resolves.toBeUndefined();
  });
});
