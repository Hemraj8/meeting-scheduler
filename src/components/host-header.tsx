import { logOut } from '@/actions/auth';
import { Brand } from './brand';
import { HostTabs } from './host-tabs';

export function HostHeader() {
  return (
    <header className="site-header">
      <Brand />
      <HostTabs />
      <form action={logOut}>
        <button type="submit" className="button-quiet">
          Sign out
        </button>
      </form>
    </header>
  );
}
