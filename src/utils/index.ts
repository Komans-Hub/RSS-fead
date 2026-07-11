import type { Feed, FeedItem, Category } from '@/types';

// ── Date helpers ──────────────────────────────────────────────

export function formatRelativeTime(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  const s = Math.floor(diff / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);

  if (s < 60) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d === 1) return 'yesterday';
  if (d < 7) return `${d}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

export function formatDateLabel(date: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const itemDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (itemDay.getTime() === today.getTime()) return 'TODAY';
  if (itemDay.getTime() === yesterday.getTime()) return 'YESTERDAY';

  const diff = Math.floor((today.getTime() - itemDay.getTime()) / 86400000);
  if (diff < 7) {
    return date.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
  }
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }).toUpperCase();
}

// Group items by date label
export function groupItemsByDate(items: FeedItem[]): { label: string; items: FeedItem[] }[] {
  const groups = new Map<string, FeedItem[]>();
  for (const item of items) {
    const label = formatDateLabel(item.publishedAt);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push(item);
  }
  return Array.from(groups.entries()).map(([label, items]) => ({ label, items }));
}

// ── Favicon helpers ───────────────────────────────────────────

export function getFaviconUrl(feed: Feed): string {
  if (feed.faviconUrl) return feed.faviconUrl;
  try {
    const url = new URL(feed.siteUrl || feed.url);
    return `${url.origin}/favicon.ico`;
  } catch {
    return '';
  }
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

// Get a deterministic color for a feed/category based on its name
const AVATAR_COLORS = [
  '#2563eb', '#7c3aed', '#db2777', '#dc2626', '#d97706',
  '#16a34a', '#0891b2', '#0284c7', '#9333ea', '#c2410c',
];

export function getAvatarColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ── Text helpers ──────────────────────────────────────────────

export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
}

// ── Unread count helpers ──────────────────────────────────────

export function totalUnread(feeds: Feed[]): number {
  return feeds.reduce((sum, f) => sum + f.unreadCount, 0);
}

export function categoryUnread(feeds: Feed[], categoryId: string): number {
  return feeds
    .filter((f) => f.categoryId === categoryId)
    .reduce((sum, f) => sum + f.unreadCount, 0);
}

// ── Sort helpers ──────────────────────────────────────────────

export function sortedCategories(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => a.order - b.order);
}

// ── Favicon helpers ───────────────────────────────────────────
// Returns Google's favicon CDN URL for a given site URL or feed URL.
// Works for ~98% of public sites vs ~60% for raw /favicon.ico guesses.

export function googleFaviconUrl(siteOrFeedUrl: string): string {
  try {
    const domain = new URL(siteOrFeedUrl).hostname;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;
  } catch {
    return '';
  }
}

// ── Stable item ID ────────────────────────────────────────────
// Derives a deterministic ID from a feed item's guid and its parent feedId.
// Using this instead of Date.now() means re-fetching the same article always
// produces the same ID, so isRead / isBookmarked state survives refreshes.

export function stableItemId(guid: string, feedId: string): string {
  const raw = `${feedId}::${guid}`;
  let h = 5381;
  for (let i = 0; i < raw.length; i++) {
    h = (Math.imul(h, 33) ^ raw.charCodeAt(i)) >>> 0;
  }
  return `item-${h.toString(36)}`;
}
