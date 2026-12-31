import { eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { BookingForm } from '@/components/booking-form';
import { db } from '@/db';
import { hosts } from '@/db/schema';
import { getFreeSlotsForHost } from '@/lib/bookings';
import { listTimeZones } from '@/lib/time-zones';

type Props = { params: Promise<{ slug: string }> };

// cache() because the title and the page both need the host, in the same request.
const getHost = cache(async (slug: string) => {
  const [host] = await db.select().from(hosts).where(eq(hosts.slug, slug));
  return host;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const host = await getHost((await params).slug);
  return { title: host ? `Book a time with ${host.name}` : 'Link not found' };
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const host = await getHost(slug);
  if (!host) notFound();

  const slots = await getFreeSlotsForHost(host);

  return (
    <main className="page stack-large">
      <header>
        <p className="muted">{host.name}</p>
        <h1>{host.meetingTitle}</h1>
        <p className="muted">{host.meetingMinutes} minutes</p>
      </header>
      <BookingForm
        slug={slug}
        meetingMinutes={host.meetingMinutes}
        slots={slots.map((slot) => slot.toISOString())}
        timeZones={listTimeZones()}
      />
    </main>
  );
}
