import Link from 'next/link';
import { logOut } from '@/actions/auth';
import { Brand } from './brand';

export function HostHeader({ current }: { current: 'dashboard' | 'settings' }) {
  return (
    <header className="site-header">
      <Brand />
      <nav aria-label="Main">
        <Link href="/dashboard" aria-current={current === 'dashboard' ? 'page' : undefined}>
          Meetings
        </Link>
        <Link href="/settings" aria-current={current === 'settings' ? 'page' : undefined}>
          Availability
        </Link>
      </nav>
      <form action={logOut}>
        <button type="submit" className="button-quiet">
          Sign out
        </button>
      </form>
    </header>
  );
}
