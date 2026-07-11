import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Feed, Category, FeedItem } from '@/types';

// ─────────────────────────────────────────────
//  Feed Store  (categories + feed metadata)
// ─────────────────────────────────────────────

interface FeedState {
  feeds: Feed[];
  categories: Category[];

  addCategory: (name: string) => Category;
  renameCategory: (id: string, name: string) => void;
  deleteCategory: (id: string) => void;
  reorderCategories: (ids: string[]) => void;

  addFeed: (feed: Omit<Feed, 'id' | 'createdAt' | 'unreadCount'>) => Feed;
  updateFeed: (id: string, patch: Partial<Feed>) => void;
  removeFeed: (id: string) => void;
  setFeedStatus: (id: string, status: Feed['status'], errorMessage?: string) => void;
  decrementUnread: (feedId: string, count?: number) => void;
  incrementUnread: (feedId: string, count?: number) => void;

  getFeedsByCategory: (categoryId?: string) => Feed[];
  getTotalUnread: () => number;
  getCategoryUnread: (categoryId: string) => number;
}

let catCounter = 0;
let feedCounter = 0;

export const useFeedStore = create<FeedState>()(
  persist(
    (set, get) => ({
      feeds: [],
      categories: [],

      addCategory: (name) => {
        const category: Category = {
          id: `cat-${++catCounter}-${Date.now()}`,
          userId: 'local',
          name,
          order: get().categories.length,
          createdAt: new Date(),
        };
        set((s) => ({ categories: [...s.categories, category] }));
        return category;
      },

      renameCategory: (id, name) =>
        set((s) => ({ categories: s.categories.map((c) => (c.id === id ? { ...c, name } : c)) })),

      deleteCategory: (id) =>
        set((s) => ({
          categories: s.categories.filter((c) => c.id !== id),
          feeds: s.feeds.map((f) => (f.categoryId === id ? { ...f, categoryId: undefined } : f)),
        })),

      reorderCategories: (ids) =>
        set((s) => ({
          categories: ids
            .map((id, order) => { const c = s.categories.find((c) => c.id === id); return c ? { ...c, order } : null; })
            .filter(Boolean) as Category[],
        })),

      addFeed: (feedData) => {
        const feed: Feed = { ...feedData, id: `feed-${++feedCounter}-${Date.now()}`, unreadCount: 0, createdAt: new Date() };
        set((s) => ({ feeds: [...s.feeds, feed] }));
        return feed;
      },

      updateFeed: (id, patch) =>
        set((s) => ({ feeds: s.feeds.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),

      removeFeed: (id) =>
        set((s) => ({ feeds: s.feeds.filter((f) => f.id !== id) })),

      setFeedStatus: (id, status, errorMessage) =>
        set((s) => ({
          feeds: s.feeds.map((f) =>
            f.id === id
              ? { ...f, status, errorMessage, lastFetchedAt: new Date(), ...(status === 'active' ? { lastSuccessAt: new Date() } : {}) }
              : f
          ),
        })),

      decrementUnread: (feedId, count = 1) =>
        set((s) => ({ feeds: s.feeds.map((f) => (f.id === feedId ? { ...f, unreadCount: Math.max(0, f.unreadCount - count) } : f)) })),

      incrementUnread: (feedId, count = 1) =>
        set((s) => ({ feeds: s.feeds.map((f) => (f.id === feedId ? { ...f, unreadCount: f.unreadCount + count } : f)) })),

      getFeedsByCategory: (categoryId) => {
        const { feeds } = get();
        if (categoryId === undefined) return feeds.filter((f) => !f.categoryId);
        return feeds.filter((f) => f.categoryId === categoryId);
      },

      getTotalUnread: () => get().feeds.reduce((acc, f) => acc + f.unreadCount, 0),
      getCategoryUnread: (categoryId) =>
        get().feeds.filter((f) => f.categoryId === categoryId).reduce((acc, f) => acc + f.unreadCount, 0),
    }),
    { name: 'frontpage-feeds' }
  )
);

// ─────────────────────────────────────────────
//  Item State Map  (persisted — small, written often)
//
//  Only stores the mutable per-item flags: isRead and isBookmarked.
//  Kept as plain Record<id, flags> so serialisation is O(n) in flag count,
//  not O(n * articleSize). A 500-article state map is ~15 KB; the full
//  item array with content would be 300–500 KB.
// ─────────────────────────────────────────────

interface ItemFlags {
  isRead: boolean;
  isBookmarked: boolean;
}

interface ItemStateMapStore {
  flags: Record<string, ItemFlags>;
  setRead:       (id: string, val: boolean) => void;
  setBookmark:   (id: string, val: boolean) => void;
  toggleBookmark:(id: string, current: boolean) => void;
  setAllRead:    (ids: string[]) => void;
  clearFeed:     (ids: string[]) => void;
}

export const useItemStateMap = create<ItemStateMapStore>()(
  persist(
    (set) => ({
      flags: {},

      setRead: (id, val) =>
        set((s) => ({ flags: { ...s.flags, [id]: { ...s.flags[id], isRead: val, isBookmarked: s.flags[id]?.isBookmarked ?? false } } })),

      setBookmark: (id, val) =>
        set((s) => ({ flags: { ...s.flags, [id]: { ...s.flags[id], isBookmarked: val, isRead: s.flags[id]?.isRead ?? false } } })),

      toggleBookmark: (id, current) =>
        set((s) => ({ flags: { ...s.flags, [id]: { ...s.flags[id], isBookmarked: !current, isRead: s.flags[id]?.isRead ?? false } } })),

      setAllRead: (ids) =>
        set((s) => {
          const next = { ...s.flags };
          for (const id of ids) next[id] = { ...next[id], isRead: true, isBookmarked: next[id]?.isBookmarked ?? false };
          return { flags: next };
        }),

      clearFeed: (ids) =>
        set((s) => {
          const next = { ...s.flags };
          for (const id of ids) delete next[id];
          return { flags: next };
        }),
    }),
    { name: 'frontpage-item-flags' }
  )
);

// ─────────────────────────────────────────────
//  Item Content Store  (persisted — large, written rarely)
//
//  Stores the full article content array. Only written when new articles
//  are fetched or a feed is removed. Never written on read/bookmark toggles.
//  Uses a throttled storage adapter so rapid addItems calls (e.g. refreshing
//  5 feeds concurrently) don't hammer localStorage on every intermediate state.
// ─────────────────────────────────────────────

/** Throttle writes to localStorage: buffer updates and flush after quiet period. */
function throttledLocalStorage(delayMs = 1500) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendingKey = '';
  let pendingValue = '';

  return createJSONStorage<ItemContentPersistedState>(() => ({
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => {
      pendingKey   = key;
      pendingValue = value;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        try { localStorage.setItem(pendingKey, pendingValue); } catch { /* quota exceeded */ }
        timer = null;
      }, delayMs);
    },
    removeItem: (key) => localStorage.removeItem(key),
  }));
}

interface ItemContentState {
  // Raw items without mutable flags — flags live in useItemStateMap
  items: Omit<FeedItem, 'isRead' | 'isBookmarked'>[];
  isLoading: boolean;

  setItems:          (items: FeedItem[]) => void;
  addItems:          (items: FeedItem[]) => void;
  clearItemsForFeed: (feedId: string) => void;
  setLoading:        (loading: boolean) => void;
}

type PersistedFeedItem = Omit<FeedItem, 'isRead' | 'isBookmarked' | 'publishedAt' | 'fetchedAt'> & {
  publishedAt: string;
  fetchedAt: string;
};

type ItemContentPersistedState = {
  items: PersistedFeedItem[];
};

export const useItemContentStore = create<ItemContentState>()(
  persist<ItemContentState, [], [], ItemContentPersistedState>(
    (set, get) => ({
      items: [],
      isLoading: false,

      setItems: (items) =>
        set({ items: items.map(({ isRead: _r, isBookmarked: _b, ...rest }) => rest) }),

      addItems: (newItems) =>
        set((s) => {
          const existingGuids = new Set(s.items.map((i) => i.guid + i.feedId));
          const toAdd = newItems
            .filter((i) => !existingGuids.has(i.guid + i.feedId))
            .map(({ isRead: _r, isBookmarked: _b, ...rest }) => rest);
          return toAdd.length ? { items: [...s.items, ...toAdd] } : s;
        }),

      clearItemsForFeed: (feedId) =>
        set((s) => ({ items: s.items.filter((i) => i.feedId !== feedId) })),

      setLoading: (isLoading) => set({ isLoading }),
    }),
    {
      name: 'frontpage-items',
      storage: throttledLocalStorage(1500),
      // Serialise Dates to ISO strings for JSON storage
      partialize: (state) => ({
        items: state.items.map((i) => ({
          ...i,
          publishedAt: i.publishedAt instanceof Date ? i.publishedAt.toISOString() : i.publishedAt,
          fetchedAt:   i.fetchedAt   instanceof Date ? i.fetchedAt.toISOString()   : i.fetchedAt,
        })),
      }),
      merge: (persisted: unknown, current) => {
        const p   = persisted as { items?: unknown[] };
        const raw = p?.items ?? [];
        const items = (raw as Record<string, unknown>[]).map((i) => ({
          ...i,
          publishedAt: new Date(i.publishedAt as string),
          fetchedAt:   new Date(i.fetchedAt   as string),
        })) as Omit<FeedItem, 'isRead' | 'isBookmarked'>[];
        return { ...current, items };
      },
    }
  )
);

// ─────────────────────────────────────────────
//  useItemStore  —  unified read-only view
//
//  Merges content + flags into FeedItem[] for components that need
//  the full shape. Only recomputes when either store changes.
//  For write operations call useItemStateMap or useItemContentStore directly.
// ─────────────────────────────────────────────

interface ItemStore {
  items: FeedItem[];
  isLoading: boolean;

  // Write actions (delegated to the right underlying store)
  addItems:          (items: FeedItem[]) => void;
  setItems:          (items: FeedItem[]) => void;
  clearItemsForFeed: (feedId: string) => void;
  setLoading:        (v: boolean) => void;

  markRead:               (itemId: string) => void;
  markUnread:             (itemId: string) => void;
  markAllReadForFeed:     (feedId: string) => void;
  markAllReadForCategory: (categoryId: string) => void;
  markAllRead:            () => void;
  toggleBookmark:         (itemId: string) => void;

  getItemsByFeed:     (feedId: string) => FeedItem[];
  getItemsByCategory: (categoryId: string) => FeedItem[];
  getBookmarked:      () => FeedItem[];
}

function mergeFlags(
  content: Omit<FeedItem, 'isRead' | 'isBookmarked'>[],
  flags: Record<string, ItemFlags>
): FeedItem[] {
  return content.map((c) => ({
    ...c,
    isRead:       flags[c.id]?.isRead       ?? false,
    isBookmarked: flags[c.id]?.isBookmarked ?? false,
  }));
}

export const useItemStore = create<ItemStore>()((set, get, api) => {
  // Subscribe to both underlying stores and recompute merged items
  // whenever either changes. This avoids duplicating state.
  function recompute() {
    const content   = useItemContentStore.getState().items;
    const flags     = useItemStateMap.getState().flags;
    const isLoading = useItemContentStore.getState().isLoading;
    api.setState({ items: mergeFlags(content, flags), isLoading });
  }

  // Initial population
  const initialContent   = useItemContentStore.getState().items;
  const initialFlags     = useItemStateMap.getState().flags;
  const initialLoading   = useItemContentStore.getState().isLoading;

  useItemContentStore.subscribe(recompute);
  useItemStateMap.subscribe(recompute);

  return {
    items:     mergeFlags(initialContent, initialFlags),
    isLoading: initialLoading,

    // ── Content writes ──────────────────────────
    addItems: (items) => {
      useItemContentStore.getState().addItems(items);
      // Seed flags for new items (isRead: false, isBookmarked: false)
      // only if not already present (preserves state across re-fetches)
      const existingFlags = useItemStateMap.getState().flags;
      const toSeed = items.filter((i) => !existingFlags[i.id]);
      if (toSeed.length) {
        const seedPatch: Record<string, ItemFlags> = {};
        for (const i of toSeed) seedPatch[i.id] = { isRead: i.isRead, isBookmarked: i.isBookmarked };
        useItemStateMap.setState((s) => ({ flags: { ...s.flags, ...seedPatch } }));
      }
    },

    setItems: (items) => {
      useItemContentStore.getState().setItems(items);
    },

    clearItemsForFeed: (feedId) => {
      const ids = useItemContentStore.getState().items
        .filter((i) => i.feedId === feedId)
        .map((i) => i.id);
      useItemContentStore.getState().clearItemsForFeed(feedId);
      useItemStateMap.getState().clearFeed(ids);
    },

    setLoading: (v) => useItemContentStore.getState().setLoading(v),

    // ── Flag writes (fast — small store, no throttle) ──
    markRead:   (id) => useItemStateMap.getState().setRead(id, true),
    markUnread: (id) => useItemStateMap.getState().setRead(id, false),

    markAllReadForFeed: (feedId) => {
      const ids = get().items.filter((i) => i.feedId === feedId).map((i) => i.id);
      useItemStateMap.getState().setAllRead(ids);
    },
    markAllReadForCategory: (categoryId) => {
      const ids = get().items.filter((i) => i.categoryId === categoryId).map((i) => i.id);
      useItemStateMap.getState().setAllRead(ids);
    },
    markAllRead: () => {
      const ids = get().items.map((i) => i.id);
      useItemStateMap.getState().setAllRead(ids);
    },
    toggleBookmark: (id) => {
      const current = useItemStateMap.getState().flags[id]?.isBookmarked ?? false;
      useItemStateMap.getState().toggleBookmark(id, current);
    },

    // ── Selectors ────────────────────────────────
    getItemsByFeed:     (feedId)     => get().items.filter((i) => i.feedId === feedId),
    getItemsByCategory: (categoryId) => get().items.filter((i) => i.categoryId === categoryId),
    getBookmarked:      ()           => get().items.filter((i) => i.isBookmarked),
  };
});
