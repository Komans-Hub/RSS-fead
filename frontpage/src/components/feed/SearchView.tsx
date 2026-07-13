import { useMemo, useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, X, ArrowLeft } from 'lucide-react';
import { useItemStore, useFeedStore } from '@/stores/feedStore';
import { useUIStore } from '@/stores/uiStore';
import { ArticleCard } from './ArticleCard';
import styles from './SearchView.module.css';

export function SearchView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setSearchQuery } = useUIStore();
  const { items } = useItemStore();
  const { feeds, categories } = useFeedStore();

  const query = searchParams.get('q') ?? '';

  // Local input mirrors the URL param so the field stays in sync when
  // the TopNav debounce updates the URL from the outside.
  const [localQuery, setLocalQuery] = useState(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep local value in sync if the URL changes externally (TopNav debounce)
  useEffect(() => { setLocalQuery(query); }, [query]);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const [filterFeed, setFilterFeed] = useState('');
  const [filterCat, setFilterCat]   = useState('');

  const handleChange = (value: string) => {
    setLocalQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!value.trim()) {
      setSearchQuery('');
      setSearchParams({}, { replace: true });
      return;
    }
    debounceRef.current = setTimeout(() => {
      setSearchQuery(value.trim());
      setSearchParams({ q: value.trim() }, { replace: true });
    }, 220);
  };

  const handleClear = () => {
    setLocalQuery('');
    setSearchQuery('');
    navigate('/dashboard');
  };

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return items.filter(item => {
      const matchesText = item.title.toLowerCase().includes(q)
        || item.excerpt.toLowerCase().includes(q)
        || item.feedTitle.toLowerCase().includes(q)
        || (item.author?.toLowerCase().includes(q) ?? false);
      const matchesFeed = !filterFeed || item.feedId === filterFeed;
      const matchesCat  = !filterCat  || item.categoryId === filterCat;
      return matchesText && matchesFeed && matchesCat;
    }).sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  }, [query, items, filterFeed, filterCat]);

  return (
    <div className={styles.root}>
      {/* Header — editable input, not static text */}
      <div className={styles.header}>
        <button className={styles.back} onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={16} />
        </button>

        <div className={styles.searchBox}>
          <Search size={15} className={styles.searchIcon} />
          <input
            ref={inputRef}
            type="search"
            value={localQuery}
            onChange={e => handleChange(e.target.value)}
            placeholder="Search articles…"
            className={styles.searchInput}
            aria-label="Search articles"
          />
          {localQuery && (
            <button className={styles.clearBtn} onClick={handleClear} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </div>

        <span className={styles.resultCount}>
          {query.trim() && results.length > 0
            ? `${results.length} result${results.length !== 1 ? 's' : ''}`
            : ''}
        </span>
      </div>

      {/* Filters */}
      {(feeds.length > 0 || categories.length > 0) && (
        <div className={styles.filters}>
          <select
            className={styles.filter}
            value={filterCat}
            onChange={e => { setFilterCat(e.target.value); setFilterFeed(''); }}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select
            className={styles.filter}
            value={filterFeed}
            onChange={e => { setFilterFeed(e.target.value); setFilterCat(''); }}
            aria-label="Filter by feed"
          >
            <option value="">All feeds</option>
            {feeds.map(f => <option key={f.id} value={f.id}>{f.title}</option>)}
          </select>

          {(filterFeed || filterCat) && (
            <button
              className={styles.clearFilter}
              onClick={() => { setFilterFeed(''); setFilterCat(''); }}
            >
              <X size={12} /> Clear filters
            </button>
          )}
        </div>
      )}

      {/* Results */}
      <div className={styles.results}>
        {!query.trim() ? (
          <div className={styles.empty}>
            <Search size={32} className={styles.emptyIcon} />
            <p>Start typing to search your articles</p>
          </div>
        ) : results.length === 0 ? (
          <div className={styles.empty}>
            <Search size={32} className={styles.emptyIcon} />
            <p>No results for <strong>"{query}"</strong></p>
            <p className={styles.emptySub}>Try a different search term or remove filters</p>
          </div>
        ) : (
          results.map(item => (
            <ArticleCard key={item.id} item={item} layout="list" />
          ))
        )}
      </div>
    </div>
  );
}
