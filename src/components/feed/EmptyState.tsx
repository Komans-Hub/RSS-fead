import { Rss, BookmarkX, SearchX } from 'lucide-react';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  type: 'no-feeds' | 'all-read' | 'no-saved' | 'no-results';
  query?: string;
  onAddFeed?: () => void;
}

const CONFIG = {
  'no-feeds': {
    Icon: Rss,
    title: 'No feeds yet',
    desc: 'Add your first RSS or Atom feed to get started. Try a blog you love, a news site, or a developer newsletter.',
    cta: 'Add your first feed',
  },
  'all-read': {
    Icon: Rss,
    title: "You're all caught up!",
    desc: 'No unread articles. Take a break, or check back later for new content from your feeds.',
    cta: null,
  },
  'no-saved': {
    Icon: BookmarkX,
    title: 'No saved articles',
    desc: 'Bookmark articles from your feed to read them later. They\'ll appear here.',
    cta: null,
  },
  'no-results': {
    Icon: SearchX,
    title: 'No results found',
    desc: '',
    cta: null,
  },
};

export function EmptyState({ type, query, onAddFeed }: EmptyStateProps) {
  const config = CONFIG[type];
  const { Icon, title, cta } = config;
  const desc = type === 'no-results'
    ? `No articles match "${query}". Try a different search term.`
    : config.desc;

  return (
    <div className={styles.container}>
      <div className={styles.iconWrap}>
        <Icon size={32} className={styles.icon} />
      </div>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.desc}>{desc}</p>
      {cta && onAddFeed && (
        <button className={styles.cta} onClick={onAddFeed}>{cta}</button>
      )}
    </div>
  );
}
