import { eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Avatar } from '@/components/avatar';
import { BackToMeetings } from '@/components/back-to-meetings';
import { BookingForm } from '@/components/booking-form';
import { Icon } from '@/components/icon';
import { db } from '@/db';
import { hosts } from '@/db/schema';
import { getFreeSlotsForHost } from '@/lib/bookings';
import { cityOf, listTimeZones } from '@/lib/time-zones';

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
    <main className="page page-guest">
      <BackToMeetings hostId={host.id} />
      <div className="pick">
        <header className="pick-intro">
          <Avatar name={host.name} />
          <div>
            <p className="muted">{host.name}</p>
            <h1>{host.meetingTitle}</h1>
          </div>
          <ul className="facts">
            <li>
              <Icon name="clock" />
              {host.meetingMinutes} minutes
            </li>
            <li>
              <Icon name="map-pin" />
              {host.name.split(' ')[0]} is in {cityOf(host.timeZone)}
            </li>
          </ul>
        </header>
        <BookingForm
          slug={slug}
          meetingMinutes={host.meetingMinutes}
          slots={slots.map((slot) => slot.toISOString())}
          timeZones={listTimeZones()}
          others={[{ name: host.name, timeZone: host.timeZone }]}
        />
      </div>
    </main>
  );
}
