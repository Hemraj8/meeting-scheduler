import Link from 'next/link';
import { getSignedInHost } from '@/lib/session';
import { Icon } from './icon';

/** The way back for a host who looks at a page made for guests. Guests don't see it. */
export async function BackToMeetings({ hostId }: { hostId: string }) {
  const signedInHost = await getSignedInHost();
  if (signedInHost?.id !== hostId) return null;

  return (
    <Link href="/dashboard" className="button-quiet back-to-meetings">
      <Icon name="arrow-left" />
      Your meetings
    </Link>
  );
}
