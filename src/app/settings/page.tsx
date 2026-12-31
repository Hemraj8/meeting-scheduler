import { and, asc, eq, gte } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DaysOffEditor } from '@/components/days-off-editor';
import { HostHeader } from '@/components/host-header';
import { SettingsForm } from '@/components/settings-form';
import { db } from '@/db';
import { daysOff, weeklyHours } from '@/db/schema';
import { dayKey } from '@/lib/format';
import { requireHost } from '@/lib/session';
import { listTimeZones } from '@/lib/time-zones';

export const metadata: Metadata = { title: 'Availability' };

export default async function SettingsPage() {
  const host = await requireHost();
  const hours = await db
    .select({
      weekday: weeklyHours.weekday,
      startMinute: weeklyHours.startMinute,
      endMinute: weeklyHours.endMinute,
    })
    .from(weeklyHours)
    .where(eq(weeklyHours.hostId, host.id))
    .orderBy(asc(weeklyHours.weekday), asc(weeklyHours.startMinute));

  const today = dayKey(new Date(), host.timeZone);
  const upcomingDaysOff = await db
    .select()
    .from(daysOff)
    .where(and(eq(daysOff.hostId, host.id), gte(daysOff.lastDay, today)))
    .orderBy(asc(daysOff.firstDay));

  return (
    <div className="page">
      <HostHeader current="settings" />
      <main className="stack-large">
        <div className="section-head">
          <h1>Availability</h1>
          <Link href={`/book/${host.slug}`}>See what guests see</Link>
        </div>
        <SettingsForm
          saved={{
            meetingTitle: host.meetingTitle,
            meetingPlace: host.meetingPlace,
            meetingMinutes: host.meetingMinutes,
            gapMinutes: host.gapMinutes,
            timeZone: host.timeZone,
            hours,
          }}
          timeZones={listTimeZones()}
        >
          <DaysOffEditor daysOff={upcomingDaysOff} today={today} />
        </SettingsForm>
      </main>
    </div>
  );
}
