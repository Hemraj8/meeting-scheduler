'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/dashboard', name: 'Meetings' },
  { href: '/settings', name: 'Availability' },
];

/** The header stays when the page changes, so the tabs read the address themselves. */
export function HostTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      {TABS.map(({ href, name }) => (
        <Link key={href} href={href} aria-current={href === pathname ? 'page' : undefined}>
          {name}
        </Link>
      ))}
    </nav>
  );
}
