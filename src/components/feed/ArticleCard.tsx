import { useCallback } from 'react';
import { Bookmark, BookmarkCheck, ExternalLink, Circle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFeedStore, useItemStore } from '@/stores/feedStore';
import { FeedFavicon } from '@/components/ui/FeedFavicon';
import { CategoryBadge } from '@/components/ui/CategoryBadge';
import { formatRelativeTime, formatFullDate } from '@/utils';
import type { FeedItem } from '@/types';
import styles from './ArticleCard.module.css';

interface ArticleCardProps {
  item: FeedItem;
  layout?: 'list' | 'grid';
  isSelected?: boolean;
  onSelect?: (id: string) => void;
}

export function ArticleCard({ item, layout = 'list', isSelected = false, onSelect }: ArticleCardProps) {
  const navigate = useNavigate();
  const { markRead, markUnread, toggleBookmark } = useItemStore();
  const { decrementUnread, incrementUnread } = useFeedStore();

  const handleOpen = useCallback(() => {
    onSelect?.(item.id);
    if (!item.isRead) {
      markRead(item.id);
      decrementUnread(item.feedId);
    }
    // Open reader if full content available, else open externally
    if (item.content) {
      navigate('/dashboard/item/' + item.id);
    } else {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    }
  }, [item, markRead, decrementUnread, navigate, onSelect]);

  const handleToggleRead = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.isRead) {
      markUnread(item.id);
      incrementUnread(item.feedId);
    } else {
      markRead(item.id);
      decrementUnread(item.feedId);
    }
  }, [item, markRead, markUnread, decrementUnread, incrementUnread]);

  const handleBookmark = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    toggleBookmark(item.id);
  }, [item.id, toggleBookmark]);

  const handleExternalLink = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(item.url, '_blank', 'noopener,noreferrer');
  }, [item.url]);

  return (
    <article
      className={styles.card}
      data-layout={layout}
      data-read={item.isRead}
      data-selected={isSelected}
      data-item-id={item.id}
      onClick={handleOpen}
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleOpen(); } }}
      role="button"
      aria-label={item.title}
    >
      {/* Unread dot */}
      <div className={styles.unreadCol}>
        <button
          className={styles.unreadDot}
          onClick={handleToggleRead}
          title={item.isRead ? 'Mark unread' : 'Mark read'}
          aria-label={item.isRead ? 'Mark as unread' : 'Mark as read'}
        >
          {!item.isRead && <Circle size={7} className={styles.dot} fill="currentColor" />}
        </button>
      </div>

      {/* Body */}
      <div className={styles.body}>
        <div className={styles.meta}>
          <FeedFavicon title={item.feedTitle} faviconUrl={item.feedFaviconUrl} size="sm" />
          <span className={styles.feedName}>{item.feedTitle}</span>
          <span className={styles.dot2} aria-hidden>·</span>
          <time
            className={styles.timestamp}
            dateTime={item.publishedAt.toISOString()}
            title={formatFullDate(item.publishedAt)}
          >
            {formatRelativeTime(item.publishedAt)}
          </time>
        </div>

        <h2 className={styles.title}>{item.title}</h2>

        {layout === 'list' && item.excerpt && (
          <p className={styles.excerpt}>{item.excerpt}</p>
        )}

        <div className={styles.footer}>
          {item.categoryName && (
            <CategoryBadge name={item.categoryName} categoryId={item.categoryId} />
          )}
          <div className={styles.actions}>
            <button
              className={styles.actionBtn}
              onClick={handleBookmark}
              title={item.isBookmarked ? 'Remove bookmark' : 'Bookmark'}
              aria-label={item.isBookmarked ? 'Remove bookmark' : 'Bookmark'}
              data-active={item.isBookmarked}
            >
              {item.isBookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
            </button>
            <button
              className={styles.actionBtn}
              onClick={handleExternalLink}
              title="Open original"
              aria-label="Open original article"
            >
              <ExternalLink size={14} />
            </button>
          </div>
        </div>
      </div>

      {layout === 'grid' && item.imageUrl && (
        <div className={styles.gridImage}>
          <img src={item.imageUrl} alt="" loading="lazy" />
        </div>
      )}
    </article>
  );
}
