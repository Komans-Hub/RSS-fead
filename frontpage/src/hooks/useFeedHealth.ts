import { useMemo } from 'react';
import { useFeedStore } from '@/stores/feedStore';

export function useFeedHealth() {
  const feeds = useFeedStore((s) => s.feeds);

  return useMemo(() => {
    const active  = feeds.filter((f) => f.status === 'active').length;
    const stale   = feeds.filter((f) => f.status === 'stale').length;
    const errored = feeds.filter((f) => f.status === 'error').length;
    const total   = feeds.length;

    const allHealthy = errored === 0 && stale === 0;
    const label = allHealthy
      ? 'All feeds healthy'
      : errored > 0
        ? `${errored} feed${errored > 1 ? 's' : ''} erroring`
        : `${stale} feed${stale > 1 ? 's' : ''} stale`;

    return { active, stale, errored, total, allHealthy, label };
  }, [feeds]);
}
