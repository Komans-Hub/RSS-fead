import { useState, useMemo } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Inbox, Bookmark, ChevronDown, ChevronRight, CheckCircle, AlertCircle, AlertTriangle, Rss, Plus, Upload, MoreHorizontal } from 'lucide-react';
import { useFeedStore, useItemStore } from '@/stores/feedStore';
import { useUIStore } from '@/stores/uiStore';
import { UnreadBadge } from '@/components/ui/UnreadBadge';
import { FeedFavicon } from '@/components/ui/FeedFavicon';
import { categoryUnread, totalUnread, sortedCategories } from '@/utils';
import type { Category, Feed } from '@/types';
import styles from './Sidebar.module.css';

const CATEGORY_DOTS: Record<string, string> = {
  'cat-frontend': '#2563eb',
  'cat-design':   '#db2777',
  'cat-backend':  '#16a34a',
  'cat-general':  '#d97706',
  'cat-ai':       '#9333ea',
};
function getDotColor(id: string) {
  if (CATEGORY_DOTS[id]) return CATEGORY_DOTS[id];
  // Deterministic fallback for user-created categories
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  const colors = ['#2563eb','#7c3aed','#db2777','#dc2626','#d97706','#16a34a','#0891b2','#9333ea'];
  return colors[Math.abs(hash) % colors.length];
}

export function Sidebar() {
  const { feeds, categories } = useFeedStore();
  const { items } = useItemStore();
  const { openModal } = useUIStore();
  const bookmarkCount    = useMemo(() => items.filter(i => i.isBookmarked).length, [items]);
  const totalUnreadCount = useMemo(() => totalUnread(feeds), [feeds]);
  const sorted           = useMemo(() => sortedCategories(categories), [categories]);
  const errorCount       = useMemo(() => feeds.filter(f => f.status === 'error').length, [feeds]);
  const staleCount       = useMemo(() => feeds.filter(f => f.status === 'stale').length, [feeds]);
  const uncategorized    = useMemo(() => feeds.filter(f => !f.categoryId), [feeds]);

  return (
    <div className={styles.sidebar}>
      {/* ── Primary nav ───────────────────────── */}
      <div className={styles.section}>
        <NavLink to="/dashboard" end className={({ isActive }) => styles.navItem + (isActive ? ' ' + styles.active : '')}>
          <Inbox size={15} className={styles.navIcon} />
          <span className={styles.navLabel}>All Items</span>
          <UnreadBadge count={totalUnreadCount} />
        </NavLink>
        <NavLink to="/dashboard/saved" className={({ isActive }) => styles.navItem + (isActive ? ' ' + styles.active : '')}>
          <Bookmark size={15} className={styles.navIcon} />
          <span className={styles.navLabel}>Saved</span>
          {bookmarkCount > 0 && <UnreadBadge count={bookmarkCount} />}
        </NavLink>
      </div>

      {/* ── Categories ────────────────────────── */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionLabel}>CATEGORIES</span>
          <button
            className={styles.sectionAction}
            onClick={() => openModal('add-feed')}
            title="Add feed"
            aria-label="Add feed"
          >
            <Plus size={12} />
          </button>
        </div>

        {sorted.map(cat => (
          <CategoryRow key={cat.id} category={cat} feeds={feeds} />
        ))}

        {sorted.length === 0 && uncategorized.length === 0 && (
          <button className={styles.addFirstFeed} onClick={() => openModal('add-feed')}>
            <Plus size={13} /> Add your first feed
          </button>
        )}
      </div>

      {/* ── Uncategorized ─────────────────────── */}
      {uncategorized.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionLabel}>UNCATEGORIZED</div>
          {uncategorized.map(feed => <FeedRow key={feed.id} feed={feed} indent={false} />)}
        </div>
      )}

      {/* ── Actions ───────────────────────────── */}
      <div className={styles.actions}>
        <button className={styles.actionBtn} onClick={() => openModal('opml-import')} title="Import / Export OPML">
          <Upload size={13} /> Import / Export
        </button>
      </div>

      {/* ── Health status ─────────────────────── */}
      <div className={styles.healthBar}>
        <HealthStatus errorCount={errorCount} staleCount={staleCount} total={feeds.length} />
      </div>
    </div>
  );
}

function CategoryRow({ category, feeds }: { category: Category; feeds: Feed[] }) {
  const [open, setOpen] = useState(true);
  const navigate = useNavigate();
  const catFeeds = useMemo(() => feeds.filter(f => f.categoryId === category.id), [feeds, category.id]);
  const unread   = useMemo(() => categoryUnread(feeds, category.id), [feeds, category.id]);

  return (
    <div className={styles.catGroup}>
      <div className={styles.catRow}>
        <button className={styles.catToggle} onClick={() => setOpen(o => !o)} aria-label={open ? 'Collapse' : 'Expand'}>
          {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </button>
        <button className={styles.catBtn} onClick={() => navigate('/dashboard/category/' + category.id)}>
          <span className={styles.catDot} style={{ backgroundColor: getDotColor(category.id) }} />
          <span className={styles.catName}>{category.name}</span>
        </button>
        <UnreadBadge count={unread} />
      </div>
      {open && catFeeds.map(feed => <FeedRow key={feed.id} feed={feed} indent />)}
    </div>
  );
}

function FeedRow({ feed, indent }: { feed: Feed; indent: boolean }) {
  const { openEditFeed } = useUIStore();

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openEditFeed(feed.id);
  };

  return (
    <NavLink
      to={'/dashboard/feed/' + feed.id}
      className={({ isActive }) =>
        styles.feedRow + (indent ? ' ' + styles.feedIndented : '') + (isActive ? ' ' + styles.feedActive : '')
      }
      title={feed.title}
    >
      <FeedFavicon title={feed.title} faviconUrl={feed.faviconUrl} size="sm" />
      <span className={styles.feedName}>{feed.title}</span>
      {feed.status === 'error' && <AlertCircle size={11} className={styles.errorIcon} aria-label="Feed error" />}
      {feed.status === 'stale' && <AlertTriangle size={11} className={styles.staleIcon} aria-label="Feed stale" />}
      {feed.unreadCount > 0 && <UnreadBadge count={feed.unreadCount} />}
      <button
        className={styles.feedEditBtn}
        onClick={handleEdit}
        title="Edit feed"
        aria-label={`Edit ${feed.title}`}
      >
        <MoreHorizontal size={12} />
      </button>
    </NavLink>
  );
}

function HealthStatus({ errorCount, staleCount, total }: { errorCount: number; staleCount: number; total: number }) {
  if (total === 0) return (
    <div className={styles.health}><Rss size={13} /><span>No feeds added</span></div>
  );
  if (errorCount > 0) return (
    <div className={styles.health} data-status="error">
      <AlertCircle size={13} /><span>{errorCount} feed{errorCount > 1 ? 's' : ''} erroring</span>
    </div>
  );
  if (staleCount > 0) return (
    <div className={styles.health} data-status="warning">
      <AlertTriangle size={13} /><span>{staleCount} feed{staleCount > 1 ? 's' : ''} stale</span>
    </div>
  );
  return (
    <div className={styles.health} data-status="healthy">
      <CheckCircle size={13} /><span>All feeds healthy</span>
    </div>
  );
}
