import { useState, useRef, useEffect } from 'react';
import { X, Rss, Loader, CheckCircle, AlertCircle } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { useFeedStore, useItemStore } from '@/stores/feedStore';
import { FeedFavicon } from '@/components/ui/FeedFavicon';
import { parseFeedFromUrl } from '@/utils/feedParser';
import type { ParsedFeed } from '@/types';
import { stableItemId, googleFaviconUrl } from '@/utils';
import styles from './Modal.module.css';
import addStyles from './AddFeedModal.module.css';

type Step = 'input' | 'loading' | 'preview' | 'error';

export function AddFeedModal() {
  const { closeModal, addToast } = useUIStore();
  const { feeds, categories, addFeed } = useFeedStore();
  const { addItems } = useItemStore();

  const [url, setUrl]             = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [step, setStep]           = useState<Step>('input');
  const [error, setError]         = useState('');
  const [parsed, setParsed]       = useState<ParsedFeed | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  // -- Validate & fetch --------------------------
  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let normalized = url.trim();
    if (!normalized) { setError('Please enter a feed URL.'); return; }
    if (!normalized.startsWith('http')) normalized = 'https://' + normalized;
    try { new URL(normalized); } catch { setError('Please enter a valid URL.'); return; }
    if (feeds.some(f => f.url === normalized)) { setError('You\'re already subscribed to this feed.'); return; }

    setStep('loading');
    try {
      const result = await parseFeedFromUrl(normalized);
      setParsed(result);
      setStep('preview');
    } catch (err) {
      setError((err as Error).message || 'Could not fetch this feed. Check the URL and try again.');
      setStep('error');
    }
  };

  // -- Add feed ----------------------------------
  const handleAdd = () => {
    if (!parsed) return;

    let normalized = url.trim();
    if (!normalized.startsWith('http')) normalized = 'https://' + normalized;

    const feed = addFeed({
      userId: 'local',
      categoryId: categoryId || undefined,
      url: normalized,
      siteUrl: parsed.meta.siteUrl || new URL(normalized).origin,
      title: parsed.meta.title,
      originalTitle: parsed.meta.title,
      description: parsed.meta.description,
      faviconUrl: googleFaviconUrl(parsed.meta.siteUrl || normalized) || undefined,
      format: parsed.meta.format,
      status: 'active',
    });

    // Import items from parsed feed
    const now = new Date();
    const cat = categories.find(c => c.id === categoryId);
    const newItems = parsed.items.slice(0, 50).map((item) => ({
      id: stableItemId(item.guid, feed.id),
      feedId: feed.id,
      userId: 'local',
      guid: item.guid,
      title: item.title,
      url: item.url,
      excerpt: item.excerpt,
      content: item.content,
      author: item.author,
      imageUrl: item.imageUrl,
      publishedAt: item.publishedAt,
      fetchedAt: now,
      isRead: false,
      isBookmarked: false,
      feedTitle: feed.title,
      feedFaviconUrl: feed.faviconUrl,
      categoryId: feed.categoryId,
      categoryName: cat?.name,
    }));
    addItems(newItems);
    useFeedStore.getState().updateFeed(feed.id, { unreadCount: newItems.length });

    addToast({ type: 'success', message: `"${feed.title}" added — ${newItems.length} articles imported` });
    closeModal();
  };

  const domain = (() => {
    try { return new URL(url.startsWith('http') ? url : 'https://' + url).hostname.replace('www.', ''); } catch { return ''; }
  })();

  return (
    <div className={styles.overlay} onClick={closeModal}>
      <div className={styles.modal} onClick={e => e.stopPropagation()} role="dialog" aria-modal aria-label="Add feed">
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <Rss size={18} className={styles.headerIcon} />
            <h2 className={styles.headerTitle}>Add feed</h2>
          </div>
          <button className={styles.closeBtn} onClick={closeModal} aria-label="Close"><X size={18} /></button>
        </div>

        <div className={styles.body}>
          {/* -- Input step -------------------- */}
          {(step === 'input' || step === 'error') && (
            <form onSubmit={handleValidate} className={addStyles.form}>
              <p className={addStyles.hint}>
                Paste a feed URL directly, or enter any website — we'll find the feed.
              </p>

              {error && (
                <div className={addStyles.errorBox}>
                  <AlertCircle size={14} />
                  <span>{error}</span>
                </div>
              )}

              <label className={addStyles.label}>
                Feed URL
                <input
                  ref={inputRef}
                  type="url"
                  value={url}
                  onChange={e => { setUrl(e.target.value); setError(''); }}
                  className={addStyles.input}
                  placeholder="https://example.com/feed.xml"
                  autoComplete="url"
                />
              </label>

              <label className={addStyles.label}>
                Category <span className={addStyles.optional}>(optional)</span>
                <select
                  className={addStyles.select}
                  value={categoryId}
                  onChange={e => setCategoryId(e.target.value)}
                >
                  <option value="">Uncategorized</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </label>

              <div className={styles.footer}>
                <button type="button" className={styles.btnSecondary} onClick={closeModal}>Cancel</button>
                <button type="submit" className={styles.btnPrimary}>Continue</button>
              </div>
            </form>
          )}

          {/* -- Loading ----------------------- */}
          {step === 'loading' && (
            <div className={addStyles.loading}>
              <Loader size={28} className={addStyles.loadingSpinner} />
              <p className={addStyles.loadingText}>Fetching <strong>{domain}</strong>…</p>
              <p className={addStyles.loadingHint}>Validating feed format and importing articles</p>
            </div>
          )}

          {/* -- Preview ----------------------- */}
          {step === 'preview' && parsed && (
            <div className={addStyles.preview}>
              <div className={addStyles.previewCard}>
                <FeedFavicon
                  title={parsed.meta.title}
                  faviconUrl={googleFaviconUrl(parsed.meta.siteUrl || url) || undefined}
                  size="md"
                />
                <div className={addStyles.previewInfo}>
                  <p className={addStyles.previewTitle}>{parsed.meta.title}</p>
                  {parsed.meta.description && (
                    <p className={addStyles.previewDesc}>{parsed.meta.description}</p>
                  )}
                  <p className={addStyles.previewMeta}>
                    <CheckCircle size={11} style={{ color: 'var(--color-success)' }} />
                    {parsed.items.length} articles · {parsed.meta.format.toUpperCase()}
                  </p>
                </div>
              </div>

              <div className={addStyles.previewUrl}>{url}</div>

              <div className={styles.footer}>
                <button className={styles.btnSecondary} onClick={() => setStep('input')}>Back</button>
                <button className={styles.btnPrimary} onClick={handleAdd}>
                  Add feed
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
