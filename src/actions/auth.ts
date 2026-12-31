'use server';

import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { hosts, weeklyHours } from '@/db/schema';
import { looksLikeEmail, readText, type FormState } from '@/lib/form';
import { hashPassword, isPasswordCorrect } from '@/lib/password';
import { endSession, startSession } from '@/lib/session';
import { isTimeZone } from '@/lib/time-zones';
import { DEFAULT_HOURS } from '@/lib/weekly-hours';

export async function signUp(_previous: FormState, form: FormData): Promise<FormState> {
  const name = readText(form, 'name');
  const email = readText(form, 'email').toLowerCase();
  const password = String(form.get('password') ?? '');
  const browserZone = readText(form, 'timeZone');

  if (!name || name.length > 80) return { error: 'Enter your name, up to 80 characters.' };
  if (!looksLikeEmail(email)) return { error: 'Enter a valid email address.' };
  if (password.length < 8) return { error: 'Use a password with at least 8 characters.' };
  if (password.length > 200) return { error: 'Use a password with at most 200 characters.' };

  const passwordHash = await hashPassword(password);

  const hostId = await db.transaction(async (tx) => {
    const [host] = await tx
      .insert(hosts)
      .values({
        name,
        email,
        passwordHash,
        slug: makeSlug(name),
        timeZone: isTimeZone(browserZone) ? browserZone : 'UTC',
        meetingTitle: `Meeting with ${name}`,
      })
      // Returns no row if the email already has an account.
      .onConflictDoNothing({ target: hosts.email })
      .returning({ id: hosts.id });
    if (!host) return undefined;

    await tx.insert(weeklyHours).values(DEFAULT_HOURS.map((range) => ({ ...range, hostId: host.id })));
    return host.id;
  });

  if (!hostId) return { error: 'This email already has an account. Sign in instead.' };

  await startSession(hostId);
  redirect('/dashboard');
}

export async function logIn(_previous: FormState, form: FormData): Promise<FormState> {
  const email = readText(form, 'email').toLowerCase();
  const password = String(form.get('password') ?? '');

  const [host] = await db.select().from(hosts).where(eq(hosts.email, email));
  // One message for both cases, so the form doesn't reveal who has an account.
  if (!host || !(await isPasswordCorrect(password, host.passwordHash))) {
    return { error: 'The email or password is wrong.' };
  }

  await startSession(host.id);
  redirect('/dashboard');
}

export async function logOut(): Promise<void> {
  await endSession();
  redirect('/');
}

/** "Priya Sharma" becomes "priya-sharma-3f9a2c". The ending keeps links unique. */
function makeSlug(name: string): string {
  const readable = name
    .normalize('NFKD') // splits "é" into "e" and an accent, which the next line drops
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${readable || 'meet'}-${randomBytes(3).toString('hex')}`;
}
