import { asc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import { HostHeader } from '@/components/host-header';
import { SettingsForm } from '@/components/settings-form';
import { db } from '@/db';
import { weeklyHours } from '@/db/schema';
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

  return (
    <div className="page">
      <HostHeader current="settings" />
      <main className="stack-large">
        <h1>Availability</h1>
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
        />
      </main>
    </div>
  );
}
