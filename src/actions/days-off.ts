'use server';

import { and, eq } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { db } from '@/db';
import { daysOff } from '@/db/schema';
import { readText, type FormState } from '@/lib/form';
import { dayKey, isDate } from '@/lib/format';
import { isUuid } from '@/lib/ids';
import { requireHost } from '@/lib/session';

export async function addDaysOff(_previous: FormState, form: FormData): Promise<FormState> {
  const host = await requireHost();
  const firstDay = readText(form, 'firstDay');
  const lastDay = readText(form, 'lastDay') || firstDay; // one day off needs only one date

  if (!isDate(firstDay) || !isDate(lastDay)) return { error: 'Choose a date.' };
  if (lastDay < firstDay) return { error: 'The last day has to be after the first day.' };
  if (lastDay < dayKey(new Date(), host.timeZone)) return { error: 'Those days are in the past.' };

  await db.insert(daysOff).values({ hostId: host.id, firstDay, lastDay });
  refresh();
  return { success: 'Blocked. Meetings that are already booked on those days stay.' };
}

export async function removeDaysOff(id: string): Promise<void> {
  const host = await requireHost();
  if (!isUuid(id)) return;
  // The host is part of the condition, so nobody can remove someone else's days off.
  await db.delete(daysOff).where(and(eq(daysOff.id, id), eq(daysOff.hostId, host.id)));
  refresh();
}
