'use server';

import { eq } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { hosts } from '@/db/schema';
import { cancelBooking, createBooking, moveBooking } from '@/lib/bookings';
import { looksLikeEmail, readText, type FormState } from '@/lib/form';
import { isTimeZone } from '@/lib/time-zones';

type BookingState = FormState & { isTimeTaken?: boolean };

export async function book(
  slug: string,
  _previous: BookingState,
  form: FormData,
): Promise<BookingState> {
  const guestName = readText(form, 'name');
  const guestEmail = readText(form, 'email').toLowerCase();
  const guestTimeZone = readText(form, 'timeZone');
  const note = readText(form, 'note');
  const startsAt = new Date(readText(form, 'startsAt'));

  if (!guestName || guestName.length > 80) return { error: 'Enter your name, up to 80 characters.' };
  if (!looksLikeEmail(guestEmail)) return { error: 'Enter a valid email address.' };
  if (note.length > 1000) return { error: 'Keep the note under 1000 characters.' };
  if (!isTimeZone(guestTimeZone)) return { error: 'Choose a time zone.' };

  const [host] = await db.select().from(hosts).where(eq(hosts.slug, slug));
  if (!host) return { error: 'This booking link no longer works.' };

  const result = await createBooking(host.id, { startsAt, guestName, guestEmail, guestTimeZone, note });
  if (!result.ok) {
    refresh(); // loads the free times again, without the one that is gone
    return { error: 'That time is no longer free. Please pick another one.', isTimeTaken: true };
  }

  redirect(`/booking/${result.bookingId}`);
}

// The next two have no sign-in check on purpose: the booking id is random and only the
// host and the guest have it, so knowing it is the permission.

export async function move(
  bookingId: string,
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await moveBooking(bookingId, new Date(readText(form, 'startsAt')));
  if (!result.ok) {
    refresh();
    return { error: 'The meeting can’t move to that time any more. Please pick another one.' };
  }
  redirect(`/booking/${bookingId}`);
}

export async function cancel(bookingId: string): Promise<void> {
  await cancelBooking(bookingId);
  refresh();
}
