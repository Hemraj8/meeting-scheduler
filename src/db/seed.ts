import './load-env';
import { eq } from 'drizzle-orm';
import type { Host } from './schema';

// Made-up account for trying the app. It isn't a secret.
const DEMO = { email: 'maya@example.com', password: 'demo-maya-2027', slug: 'maya' };

async function seed() {
  // Imported here because db/index.ts needs DATABASE_URL, which load-env sets first.
  const { db } = await import('./index');
  const { hosts, weeklyHours } = await import('./schema');
  const { createBooking, getFreeSlotsForHost } = await import('../lib/bookings');
  const { hashPassword } = await import('../lib/password');

  // Starting over makes the command safe to run again. Only the demo account is removed.
  await db.delete(hosts).where(eq(hosts.email, DEMO.email));

  const [host]: Host[] = await db
    .insert(hosts)
    .values({
      name: 'Maya Fernandes',
      email: DEMO.email,
      passwordHash: await hashPassword(DEMO.password),
      slug: DEMO.slug,
      timeZone: 'Europe/Lisbon',
      meetingTitle: 'Intro call',
      meetingPlace: 'https://meet.example.com/maya',
    })
    .returning();

  await db.insert(weeklyHours).values(
    [1, 2, 3, 4, 5].flatMap((weekday) => [
      { hostId: host.id, weekday, startMinute: 9 * 60, endMinute: 12 * 60 },
      { hostId: host.id, weekday, startMinute: 14 * 60, endMinute: 17 * 60 },
    ]),
  );

  const slots = await getFreeSlotsForHost(host);
  await createBooking(host.id, {
    startsAt: slots[3],
    guestName: 'Kenji Mori',
    guestEmail: 'kenji@example.com',
    guestTimeZone: 'Asia/Tokyo',
    note: 'Questions about the trial.',
  });
  await createBooking(host.id, {
    startsAt: slots[14],
    guestName: 'Sara Lind',
    guestEmail: 'sara@example.com',
    guestTimeZone: 'Europe/Stockholm',
    note: '',
  });

  console.log(`Demo host ready. Sign in with ${DEMO.email} / ${DEMO.password}`);
  console.log(`Booking link: /book/${DEMO.slug}`);
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
