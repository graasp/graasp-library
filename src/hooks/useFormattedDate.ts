import { useSyncExternalStore } from 'react';

import { formatDate } from '@graasp/sdk';

const subscribe = () => () => {};

/**
 * Format a date in the visitor's timezone without causing a hydration mismatch.
 *
 * The server does not know the visitor's timezone, so the server render and the
 * hydration render both output the day in UTC. Once hydrated, the date is
 * formatted with the visitor's timezone and relative to the current time.
 */
export function useFormattedDate(date: string, locale: string): string {
  const isHydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  if (isHydrated) {
    return formatDate(date, { locale });
  }

  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date));
}
