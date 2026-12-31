'use client';

import { useSyncExternalStore } from 'react';
import { getBrowserTimeZone } from '@/lib/time-zones';

const neverChanges = () => () => {};

/**
 * The visitor's time zone, or null while the page is still the server's HTML.
 *
 * Only the browser knows the zone. If the server guessed, its HTML and the
 * browser's first render would differ, and React would complain.
 */
export function useBrowserTimeZone(): string | null {
  return useSyncExternalStore(neverChanges, getBrowserTimeZone, () => null);
}
