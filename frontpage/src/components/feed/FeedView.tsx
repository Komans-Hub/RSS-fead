import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useFeedStore, useItemStore } from '@/stores/feedStore';
import { useUIStore } from '@/stores/uiStore';
import { ArticleCard } from './ArticleCard';
import { DateGroup } from './DateGroup';
import { EmptyState } from './EmptyState';
import { FeedViewHeader } from './FeedViewHeader';
import { ArticleCardSkeleton } from '@/components/ui/Skeleton';
import { groupItemsByDate, totalUnread, categoryUnread } from '@/utils';
import { refreshFeeds } from '@/utils/refreshFeeds';
import type { FeedItem } from '@/types';
import styles from './FeedView.module.css';

const PAGE_SIZE = 25;



export function FeedView() {
  const { categoryId, feedId } = useParams<{ categoryId?: string; feedId?: string }>();
  const location = useLocation();
  const isSaved = location.pathname === '/dashboard/saved';

  const { feeds, categories } = useFeedStore();
  const { items, markAllRead, markAllReadForFeed, markAllReadForCategory, isLoading } = useItemStore();
  const { markRead, markUnread, toggleBookmark } = useItemStore();
  const { decrementUnread, incrementUnread } = useFeedStore();
  const { layout, sort, openModal } = useUIStore();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const currentFeed = useMemo(
    () => feedId ? feeds.find(f => f.id === feedId) ?? null : null,
    [feedId, feeds]
  );
  const currentCat = useMemo(
    () => categoryId ? categories.find(c => c.id === categoryId) ?? null : null,
    [categoryId, categories]
  );

  // ── Filter ───────────────────────────────────
  const filteredItems = useMemo<FeedItem[]>(() => {
    if (isSaved)      return items.filter(i => i.isBookmarked);
    if (feedId)       return items.filter(i => i.feedId === feedId);
    if (categoryId)   return items.filter(i => i.categoryId === categoryId);
    return items;
  }, [items, isSaved, feedId, categoryId]);

  // ── Sort ──────────────────────────────────────
  const sortedItems = useMemo<FeedItem[]>(() => {
    const list = [...filteredItems];
    switch (sort) {
      case 'newest':       return list.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
      case 'oldest':       return list.sort((a, b) => a.publishedAt.getTime() - b.publishedAt.getTime());
      case 'unread-first': return list.sort((a, b) => {
        if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
        return b.publishedAt.getTime() - a.publishedAt.getTime();
      });
      default: return list;
    }
  }, [filteredItems, sort]);

  const visibleItems = useMemo(
    () => sortedItems.slice(0, page * PAGE_SIZE),
    [sortedItems, page]
  );
  const hasMore = visibleItems.length < sortedItems.length;

  // ── Unread count ──────────────────────────────
  const unreadCount = useMemo(() => {
    if (isSaved)    return 0;
    if (feedId)     return feeds.find(f => f.id === feedId)?.unreadCount ?? 0;
    if (categoryId) return categoryUnread(feeds, categoryId);
    return totalUnread(feeds);
  }, [isSaved, feedId, categoryId, feeds]);

  // ── View title ────────────────────────────────
  const viewTitle = useMemo(
    () => isSaved ? 'Saved' : currentFeed?.title ?? currentCat?.name ?? 'All Items',
    [isSaved, currentFeed, currentCat]
  );

  // ── Infinite scroll ───────────────────────────
  useEffect(() => {
    if (!loadMoreRef.current || !hasMore) return;
    const obs = new IntersectionObserver(
      entries => { if (entries[0].isIntersecting) setPage(p => p + 1); },
      { rootMargin: '400px' }
    );
    obs.observe(loadMoreRef.current);
    return () => obs.disconnect();
  }, [hasMore, visibleItems.length]);

  // Reset page when view changes
  useEffect(() => { setPage(1); setSelectedId(null); }, [feedId, categoryId, isSaved, sort]);

  // Scroll selected card into view
  useEffect(() => {
    if (!selectedId) return;
    const card = document.querySelector<HTMLElement>(`[data-item-id="${selectedId}"]`);
    card?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedId]);

  // ── Refresh ───────────────────────────────────
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const feedsToRefresh = feedId   ? feeds.filter(f => f.id === feedId)
      : categoryId ? feeds.filter(f => f.categoryId === categoryId)
      : feeds;

    const addedCount = await refreshFeeds(feedsToRefresh);

    setIsRefreshing(false);
    useUIStore.getState().addToast({
      type: 'success',
      message: addedCount > 0
        ? `${addedCount} new article${addedCount > 1 ? 's' : ''} fetched`
        : 'Feeds up to date',
    });
  }, [feeds, feedId, categoryId]);

  // ── Mark all read ─────────────────────────────
  const handleMarkAllRead = useCallback(() => {
    if (feedId)          { markAllReadForFeed(feedId); useFeedStore.getState().updateFeed(feedId, { unreadCount: 0 }); }
    else if (categoryId) { markAllReadForCategory(categoryId); feeds.filter(f => f.categoryId === categoryId).forEach(f => useFeedStore.getState().updateFeed(f.id, { unreadCount: 0 })); }
    else                 { markAllRead(); feeds.forEach(f => useFeedStore.getState().updateFeed(f.id, { unreadCount: 0 })); }
  }, [feedId, categoryId, feeds, markAllRead, markAllReadForFeed, markAllReadForCategory]);

  // ── Keyboard navigation + article actions ────
  // Declared after handleRefresh so the closure always captures the live callback.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.target as HTMLElement).isContentEditable) return;

      // ── Navigation ──────────────────────────
      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedId(prev => {
          const idx = prev ? visibleItems.findIndex(i => i.id === prev) : -1;
          return visibleItems[Math.min(idx + 1, visibleItems.length - 1)]?.id ?? null;
        });
        return;
      }
      if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedId(prev => {
          const idx = prev ? visibleItems.findIndex(i => i.id === prev) : 1;
          return visibleItems[Math.max(idx - 1, 0)]?.id ?? null;
        });
        return;
      }

      if (e.key === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleRefresh();
        return;
      }

      // ── Article actions (require a selected item) ──
      if (!selectedId) return;
      const selected = visibleItems.find(i => i.id === selectedId);
      if (!selected) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        document.querySelector<HTMLElement>(`[data-item-id="${selectedId}"]`)?.click();
        return;
      }
      if (e.key === 'o') {
        window.open(selected.url, '_blank', 'noopener,noreferrer');
        return;
      }
      if (e.key === 's') {
        toggleBookmark(selected.id);
        return;
      }
      if (e.key === 'm') {
        if (selected.isRead) { markUnread(selected.id); incrementUnread(selected.feedId); }
        else                 { markRead(selected.id);   decrementUnread(selected.feedId); }
        return;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [visibleItems, selectedId, handleRefresh, toggleBookmark, markRead, markUnread, decrementUnread, incrementUnread]);

  // ── Grouped (list mode) ───────────────────────
  const groups = useMemo(() => groupItemsByDate(visibleItems), [visibleItems]);

  const hasFeedsAtAll = feeds.length > 0;

  return (
    <div className={styles.view}>
      <FeedViewHeader
        title={viewTitle}
        unreadCount={unreadCount}
        onRefresh={handleRefresh}
        onMarkAllRead={handleMarkAllRead}
        isRefreshing={isRefreshing}
      />

      <div className={styles.feedList}>
        {isLoading ? (
          <div className={styles.skeletons}>
            {Array.from({ length: 5 }).map((_, i) => <ArticleCardSkeleton key={i} />)}
          </div>
        ) : !hasFeedsAtAll ? (
          <EmptyState type="no-feeds" onAddFeed={() => openModal('add-feed')} />
        ) : sortedItems.length === 0 ? (
          <EmptyState type={isSaved ? 'no-saved' : 'all-read'} />
        ) : layout === 'grid' ? (
          <div className={styles.gridWrap}>
            {visibleItems.map(item => (
              <ArticleCard
                key={item.id}
                item={item}
                layout="grid"
                isSelected={item.id === selectedId}
                onSelect={setSelectedId}
              />
            ))}
          </div>
        ) : (
          groups.map(({ label, items: groupItems }) => (
            <DateGroup
              key={label}
              label={label}
              items={groupItems}
              layout="list"
              selectedId={selectedId ?? undefined}
            />
          ))
        )}

        {hasMore && (
          <div ref={loadMoreRef} className={styles.loadMore}>
            <span className={styles.loadMoreSpinner} />
            <span>Loading more…</span>
          </div>
        )}
      </div>
    </div>
  );
}
