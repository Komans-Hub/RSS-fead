import { LayoutList, LayoutGrid, AlignJustify, RefreshCw, CheckCheck, ChevronDown } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { useItemStore, useFeedStore } from '@/stores/feedStore';
import type { SortMode } from '@/types';
import styles from './FeedViewHeader.module.css';

interface FeedViewHeaderProps {
  title: string;
  unreadCount: number;
  onRefresh?: () => void;
  onMarkAllRead?: () => void;
  isRefreshing?: boolean;
}

export function FeedViewHeader({
  title,
  unreadCount,
  onRefresh,
  onMarkAllRead,
  isRefreshing = false,
}: FeedViewHeaderProps) {
  const { layout, setLayout, sort, setSort } = useUIStore();

  return (
    <div className={styles.header}>
      <div className={styles.left}>
        <h1 className={styles.title}>{title}</h1>
        {unreadCount > 0 && (
          <span className={styles.unreadPill}>{unreadCount > 99 ? '99+' : unreadCount} unread</span>
        )}
      </div>

      <div className={styles.right}>
        {/* Layout toggle */}
        <div className={styles.layoutToggle} role="group" aria-label="Layout">
          <button
            className={styles.layoutBtn}
            data-active={layout === 'list'}
            onClick={() => setLayout('list')}
            title="List view"
            aria-label="List view"
          >
            <LayoutList size={16} />
          </button>
          <button
            className={styles.layoutBtn}
            data-active={layout === 'grid'}
            onClick={() => setLayout('grid')}
            title="Grid view"
            aria-label="Grid view"
          >
            <LayoutGrid size={16} />
          </button>
          <button
            className={styles.layoutBtn}
            data-active={false}
            title="Magazine view (coming soon)"
            aria-label="Magazine view"
            disabled
          >
            <AlignJustify size={16} />
          </button>
        </div>

        {/* Sort */}
        <div className={styles.sortWrap}>
          <select
            className={styles.sortSelect}
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            aria-label="Sort order"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="unread-first">Unread first</option>
          </select>
          <ChevronDown size={13} className={styles.sortArrow} />
        </div>

        {/* Actions */}
        <button
          className={styles.actionBtn}
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Refresh feeds"
          aria-label="Refresh feeds"
        >
          <RefreshCw size={14} className={isRefreshing ? styles.spinning : ''} />
          <span>Refresh</span>
        </button>

        <button
          className={styles.actionBtn}
          onClick={onMarkAllRead}
          disabled={unreadCount === 0}
          title="Mark all as read"
          aria-label="Mark all as read"
        >
          <CheckCheck size={14} />
          <span>Mark all read</span>
        </button>
      </div>
    </div>
  );
}
