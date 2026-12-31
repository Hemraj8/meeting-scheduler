'use server';

import { eq } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { db } from '@/db';
import { hosts, weeklyHours } from '@/db/schema';
import { readText, type FormState } from '@/lib/form';
import { requireHost } from '@/lib/session';
import { isTimeZone } from '@/lib/time-zones';
import { findHoursProblem, GAP_LENGTHS, MEETING_LENGTHS, parseHours } from '@/lib/weekly-hours';

export async function saveSettings(_previous: FormState, form: FormData): Promise<FormState> {
  const host = await requireHost();

  const meetingTitle = readText(form, 'meetingTitle');
  const meetingPlace = readText(form, 'meetingPlace');
  const meetingMinutes = Number(form.get('meetingMinutes'));
  const gapMinutes = Number(form.get('gapMinutes'));
  const timeZone = readText(form, 'timeZone');
  const hours = parseHours(readText(form, 'hours'));

  if (!meetingTitle || meetingTitle.length > 100) {
    return { error: 'Enter a meeting title, up to 100 characters.' };
  }
  if (meetingPlace.length > 300) return { error: 'Keep the place under 300 characters.' };
  if (!MEETING_LENGTHS.includes(meetingMinutes)) return { error: 'Choose a meeting length.' };
  if (!GAP_LENGTHS.includes(gapMinutes)) return { error: 'Choose a gap between meetings.' };
  if (!isTimeZone(timeZone)) return { error: 'Choose a time zone.' };
  if (!hours) return { error: 'The hours could not be read. Reload the page and try again.' };

  const problem = findHoursProblem(hours);
  if (problem) return { error: problem };

  // Replacing all rows is simpler than working out which ones changed. In one
  // transaction, so a guest never sees the moment when the old rows are gone.
  await db.transaction(async (tx) => {
    await tx
      .update(hosts)
      .set({ meetingTitle, meetingPlace, meetingMinutes, gapMinutes, timeZone })
      .where(eq(hosts.id, host.id));
    await tx.delete(weeklyHours).where(eq(weeklyHours.hostId, host.id));
    if (hours.length > 0) {
      await tx.insert(weeklyHours).values(hours.map((range) => ({ ...range, hostId: host.id })));
    }
  });

  refresh();
  return { success: 'Saved. Your link now shows these hours.' };
}
