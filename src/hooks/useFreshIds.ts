import { useRef } from 'react';

// How long a new record keeps its entrance class - longer than .de-enter runs,
// so a re-render mid-animation (realtime, polling) cannot cut it short.
const FRESH_FOR_MS = 700;
// More new ids than this at once is a load or a refresh, not something a
// person just added; those arrive without an entrance.
const MAX_FRESH_AT_ONCE = 2;

/**
 * Ids of records that have appeared since the list was first shown, for a
 * short while after they appear. The list's first contents, and any bulk
 * arrival such as the initial fetch, are taken as already seen, so only what
 * someone adds animates in - never the whole page on load.
 */
export const useFreshIds = (ids: string[]): Set<string> => {
  const firstSeen = useRef<Map<string, number> | null>(null);
  const now = Date.now();

  if (firstSeen.current === null) {
    firstSeen.current = new Map(ids.map((id) => [id, 0]));
  } else {
    const seen = firstSeen.current;
    const unseen = ids.filter((id) => !seen.has(id));
    const at = unseen.length > MAX_FRESH_AT_ONCE ? 0 : now;
    unseen.forEach((id) => seen.set(id, at));
  }

  const fresh = new Set<string>();
  firstSeen.current.forEach((at, id) => {
    if (at > 0 && now - at < FRESH_FOR_MS) fresh.add(id);
  });
  return fresh;
};
