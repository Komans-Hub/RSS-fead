// ─────────────────────────────────────────────
//  Core Entity Types
// ─────────────────────────────────────────────

export type AuthMode = 'authenticated' | 'guest' | 'unauthenticated';
export type FeedFormat = 'rss2' | 'rss1' | 'atom' | 'unknown';
export type FeedStatus = 'active' | 'stale' | 'error';
export type LayoutMode = 'list' | 'grid';
export type SortMode = 'newest' | 'oldest' | 'unread-first';
export type ThemeMode = 'light' | 'dark' | 'system';
export type AutoRefreshInterval = 15 | 30 | 60 | 'manual';
export type ModalType =
  | 'add-feed'
  | 'edit-feed'
  | 'manage-categories'
  | 'opml-import'
  | 'keyboard-shortcuts'
  | null;

export interface UserPreferences {
  theme: ThemeMode;
  defaultLayout: LayoutMode;
  defaultSort: SortMode;
  autoRefreshInterval: AutoRefreshInterval;
  markReadOnScroll: boolean;
  sidebarOpen: boolean;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  preferences: UserPreferences;
  createdAt: Date;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  color?: string;
  order: number;
  createdAt: Date;
}

export interface Feed {
  id: string;
  userId: string;
  categoryId?: string;
  url: string;
  siteUrl: string;
  title: string;
  originalTitle: string;
  description?: string;
  faviconUrl?: string;
  format: FeedFormat;
  status: FeedStatus;
  lastFetchedAt?: Date;
  lastSuccessAt?: Date;
  errorMessage?: string;
  unreadCount: number;
  createdAt: Date;
}

export interface FeedItem {
  id: string;
  feedId: string;
  userId: string;
  guid: string;
  title: string;
  url: string;
  excerpt: string;
  content?: string;
  author?: string;
  imageUrl?: string;
  publishedAt: Date;
  fetchedAt: Date;
  isRead: boolean;
  isBookmarked: boolean;
  // Denormalized for display performance
  feedTitle: string;
  feedFaviconUrl?: string;
  categoryId?: string;
  categoryName?: string;
}

// ─────────────────────────────────────────────
//  OPML Types
// ─────────────────────────────────────────────

export interface OPMLFeed {
  title: string;
  xmlUrl: string;
  htmlUrl?: string;
  category?: string;
}

export interface OPMLImportResult {
  feeds: OPMLFeed[];
  duplicates: string[];
  invalid: string[];
}

// ─────────────────────────────────────────────
//  UI / Navigation Types
// ─────────────────────────────────────────────

export type ActiveView =
  | { type: 'all' }
  | { type: 'saved' }
  | { type: 'category'; categoryId: string }
  | { type: 'feed'; feedId: string }
  | { type: 'search'; query: string }
  | { type: 'reader'; itemId: string };

export interface NavTab {
  id: string;
  label: string;
  path: string;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  duration?: number;
}

// ─────────────────────────────────────────────
//  Feed Parsing Types (raw)
// ─────────────────────────────────────────────

export interface ParsedFeedMeta {
  title: string;
  description?: string;
  siteUrl?: string;
  format: FeedFormat;
}

export interface ParsedFeedItem {
  guid: string;
  title: string;
  url: string;
  excerpt: string;
  content?: string;
  author?: string;
  imageUrl?: string;
  publishedAt: Date;
}

export interface ParsedFeed {
  meta: ParsedFeedMeta;
  items: ParsedFeedItem[];
}
