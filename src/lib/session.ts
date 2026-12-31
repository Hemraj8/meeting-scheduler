import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { hosts, sessions, type Host } from '@/db/schema';

const COOKIE_NAME = 'session';
const SESSION_DAYS = 30;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function startSession(hostId: string): Promise<void> {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60_000);
  await db.insert(sessions).values({ tokenHash: hashToken(token), hostId, expiresAt });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true, // JavaScript on the page can't read it
    sameSite: 'lax', // other sites can't send forms with it
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  cookieStore.delete(COOKIE_NAME);
}

export async function getSignedInHost(): Promise<Host | undefined> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return undefined;

  const [row] = await db
    .select({ host: hosts })
    .from(sessions)
    .innerJoin(hosts, eq(hosts.id, sessions.hostId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())));
  return row?.host;
}

/** For pages and actions that only a signed-in host may use. */
export async function requireHost(): Promise<Host> {
  const host = await getSignedInHost();
  if (!host) redirect('/login');
  return host;
}
