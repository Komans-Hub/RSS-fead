import { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Bookmark, BookmarkCheck, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { useItemStore, useFeedStore } from '@/stores/feedStore';
import { useRelativeTime } from '@/hooks/useRelativeTime';
import styles from './ReaderView.module.css';

export function ReaderView() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const items = useItemStore((s) => s.items);
  const { markRead, toggleBookmark } = useItemStore();
  const { decrementUnread } = useFeedStore();

  const item = items.find((i) => i.id === itemId);

  // Get prev/next item in the sorted list
  const sortedItems = [...items].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  const idx = sortedItems.findIndex((i) => i.id === itemId);
  const prevItem = sortedItems[idx + 1];
  const nextItem = sortedItems[idx - 1];

  // Mark as read when opened
  useEffect(() => {
    if (item && !item.isRead) {
      markRead(item.id);
      decrementUnread(item.feedId, 1);
    }
  }, [item?.id]);

  const { relative, full } = useRelativeTime(item?.publishedAt ?? new Date());

  if (!item) {
    return (
      <div className={styles.notFound}>
        <p>Article not found.</p>
        <button onClick={() => navigate(-1)}>Go back</button>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      {/* ── Reader toolbar ───────────────────── */}
      <div className={styles.toolbar}>
        <button className={styles.backBtn} onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        <div className={styles.toolbarRight}>
          {/* Prev / Next */}
          <button
            className={styles.navBtn}
            onClick={() => prevItem && navigate(`/dashboard/item/${prevItem.id}`)}
            disabled={!prevItem}
            aria-label="Previous article"
            title="Previous (j)"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            className={styles.navBtn}
            onClick={() => nextItem && navigate(`/dashboard/item/${nextItem.id}`)}
            disabled={!nextItem}
            aria-label="Next article"
            title="Next (k)"
          >
            <ChevronRight size={15} />
          </button>

          {/* Bookmark */}
          <button
            className={`${styles.toolBtn} ${item.isBookmarked ? styles.bookmarked : ''}`}
            onClick={() => toggleBookmark(item.id)}
            aria-label={item.isBookmarked ? 'Remove bookmark' : 'Bookmark'}
            title="Bookmark (s)"
          >
            {item.isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
          </button>

          {/* Open original */}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.toolBtn}
            aria-label="Open original article"
            title="Open original"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink size={15} />
          </a>
        </div>
      </div>

      {/* ── Article content ──────────────────── */}
      <div className={styles.article}>
        {/* Source info */}
        <div className={styles.source}>
          {item.feedFaviconUrl && (
            <img src={item.feedFaviconUrl} alt="" width={16} height={16} className={styles.favicon} />
          )}
          <span className={styles.sourceName}>{item.feedTitle}</span>
          {item.categoryName && (
            <span className={styles.categoryTag}>{item.categoryName}</span>
          )}
        </div>

        {/* Title */}
        <h1 className={styles.title}>{item.title}</h1>

        {/* Meta */}
        <div className={styles.articleMeta}>
          {item.author && <span className={styles.author}>By {item.author}</span>}
          <time dateTime={item.publishedAt.toISOString()} title={full}>
            {relative}
          </time>
        </div>

        {/* Cover image */}
        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt=""
            className={styles.coverImage}
            loading="lazy"
          />
        )}

        {/* Body */}
        {item.content ? (
          <div
            className={styles.body}
            dangerouslySetInnerHTML={{ __html: sanitizeContent(item.content) }}
          />
        ) : (
          <div className={styles.excerptOnly}>
            <p className={styles.excerpt}>{item.excerpt}</p>
            <div className={styles.readMoreBox}>
              <p>This feed provides a summary only.</p>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.readMoreBtn}
              >
                Read full article →
              </a>
            </div>
          </div>
        )}

        {/* Original link */}
        <div className={styles.originalLink}>
          <a href={item.url} target="_blank" rel="noopener noreferrer">
            View original at {item.feedTitle} <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {/* ── Bottom nav ───────────────────────── */}
      <div className={styles.bottomNav}>
        {prevItem ? (
          <Link to={`/dashboard/item/${prevItem.id}`} className={styles.bottomNavItem}>
            <ChevronLeft size={14} />
            <span className={styles.bottomNavLabel}>
              <span className={styles.bottomNavHint}>Previous</span>
              <span className={styles.bottomNavTitle}>{prevItem.title}</span>
            </span>
          </Link>
        ) : <div />}

        {nextItem ? (
          <Link to={`/dashboard/item/${nextItem.id}`} className={`${styles.bottomNavItem} ${styles.next}`}>
            <span className={styles.bottomNavLabel}>
              <span className={styles.bottomNavHint}>Next</span>
              <span className={styles.bottomNavTitle}>{nextItem.title}</span>
            </span>
            <ChevronRight size={14} />
          </Link>
        ) : <div />}
      </div>
    </div>
  );
}

/** Basic content sanitization - strips scripts, dangerous attrs */
function sanitizeContent(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '#');
}
