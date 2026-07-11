import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useFeedStore } from '@/stores/feedStore';
import { refreshFeeds } from '@/utils/refreshFeeds';
import { useUIStore } from '@/stores/uiStore';

/**
 * Schedules background feed refreshes according to the user's
 * autoRefreshInterval preference. Mount once at the app root.
 *
 * Intervals (in minutes): 15 | 30 | 60 | 'manual'
 * The timer resets whenever the preference changes.
 * No fetch is fired if the page is hidden (visibilitychange API).
 */
export function useAutoRefresh() {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    function start(intervalMinutes: number) {
      if (intervalRef.current) clearInterval(intervalRef.current);

      intervalRef.current = setInterval(async () => {
        // Skip while the tab is hidden — wastes CORS proxy quota & battery
        if (document.visibilityState === 'hidden') return;

        const feeds = useFeedStore.getState().feeds;
        if (feeds.length === 0) return;

        const added = await refreshFeeds(feeds);
        if (added > 0) {
          useUIStore.getState().addToast({
            type: 'info',
            message: `Auto-refresh: ${added} new article${added !== 1 ? 's' : ''}`,
          });
        }
      }, intervalMinutes * 60 * 1000);
    }

    function stop() {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    // React to preference changes
    const unsub = useAuthStore.subscribe((state) => {
      const pref = state.user?.preferences.autoRefreshInterval ?? 'manual';
      if (pref === 'manual') {
        stop();
      } else {
        start(pref);
      }
    });

    // Apply current preference on mount
    const pref = useAuthStore.getState().user?.preferences.autoRefreshInterval ?? 'manual';
    if (pref !== 'manual') start(pref);

    return () => {
      stop();
      unsub();
    };
  }, []); // runs once — store subscription handles all changes
}
