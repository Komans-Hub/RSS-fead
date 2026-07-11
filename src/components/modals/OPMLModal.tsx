import { useState, useRef } from 'react';
import { X, Upload, Download, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { useFeedStore } from '@/stores/feedStore';
// useFeedStore.getState() used below for post-import refresh
import { parseOPML, generateOPML } from '@/utils/opml';
import { refreshFeeds } from '@/utils/refreshFeeds';
import styles from './Modal.module.css';
import opmlStyles from './OPMLModal.module.css';

type Tab = 'import' | 'export';

export function OPMLModal() {
  const { closeModal, addToast } = useUIStore();
  const { feeds, categories, addFeed, addCategory } = useFeedStore();
  const [tab, setTab] = useState<Tab>('import');
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<{ imported: number; dupes: number; invalid: number } | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [fetchProgress, setFetchProgress] = useState(0);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Import ──────────────────────────────────
  const processFile = async (file: File) => {
    setError('');
    setResult(null);
    if (!file.name.endsWith('.opml') && !file.name.endsWith('.xml')) {
      setError('Please select an .opml or .xml file.'); return;
    }
    const text = await file.text();
    try {
      const parsed = parseOPML(text);
      let imported = 0;
      const newFeedIds: string[] = [];

      for (const opmlFeed of parsed.feeds) {
        // Skip already-subscribed
        if (feeds.some(f => f.url === opmlFeed.xmlUrl)) continue;

        // Find or create category
        let catId: string | undefined;
        if (opmlFeed.category) {
          const existing = categories.find(c => c.name === opmlFeed.category);
          catId = existing ? existing.id : addCategory(opmlFeed.category!).id;
        }

        const feed = addFeed({
          userId: 'local',
          categoryId: catId,
          url: opmlFeed.xmlUrl,
          siteUrl: opmlFeed.htmlUrl || '',
          title: opmlFeed.title,
          originalTitle: opmlFeed.title,
          format: 'rss2',
          status: 'active',
        });
        newFeedIds.push(feed.id);
        imported++;
      }

      setResult({
        imported,
        dupes: parsed.duplicates.length + (parsed.feeds.length - imported - parsed.invalid.length),
        invalid: parsed.invalid.length,
      });

      // Kick off a background fetch for every newly imported feed so the
      // user sees articles immediately — without blocking or closing the modal.
      if (newFeedIds.length > 0) {
        setIsFetching(true);
        setFetchProgress(0);
        const newFeeds = useFeedStore.getState().feeds.filter(f => newFeedIds.includes(f.id));
        let done = 0;
        refreshFeeds(newFeeds, () => {
          done++;
          setFetchProgress(Math.round((done / newFeeds.length) * 100));
          if (done === newFeeds.length) setIsFetching(false);
        });
      }
    } catch (e) {
      setError((e as Error).message || 'Failed to parse OPML file.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  // ── Export ──────────────────────────────────
  const handleExport = () => {
    const exportFeeds = feeds.map(f => ({
      title: f.title,
      xmlUrl: f.url,
      htmlUrl: f.siteUrl || undefined,
      categoryName: f.categoryId ? categories.find(c => c.id === f.categoryId)?.name : undefined,
    }));
    const opml = generateOPML(exportFeeds, 'Frontpage Subscriptions');
    const blob = new Blob([opml], { type: 'application/xml' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'frontpage-subscriptions.opml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addToast({ type: 'success', message: `Exported ${feeds.length} feed${feeds.length !== 1 ? 's' : ''}` });
    closeModal();
  };

  return (
    <div className={styles.overlay} onClick={closeModal}>
      <div className={styles.modal} onClick={e => e.stopPropagation()} role="dialog" aria-modal aria-label="OPML Import / Export">
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <FileText size={18} className={styles.headerIcon} />
            <h2 className={styles.headerTitle}>OPML Import / Export</h2>
          </div>
          <button className={styles.closeBtn} onClick={closeModal} aria-label="Close"><X size={18} /></button>
        </div>

        {/* Tabs */}
        <div className={opmlStyles.tabs}>
          <button className={opmlStyles.tab} data-active={tab === 'import'} onClick={() => { setTab('import'); setResult(null); setError(''); }}>
            <Upload size={14} /> Import
          </button>
          <button className={opmlStyles.tab} data-active={tab === 'export'} onClick={() => setTab('export')}>
            <Download size={14} /> Export
          </button>
        </div>

        <div className={styles.body}>
          {tab === 'import' && (
            <div className={opmlStyles.importPane}>
              {!result ? (
                <>
                  <p className={opmlStyles.hint}>
                    Import an OPML file from Feedly, Inoreader, NewsBlur, or any RSS reader.
                    Categories and folder structure are preserved.
                  </p>

                  {error && <p className={opmlStyles.error}>{error}</p>}

                  {/* Drop zone */}
                  <div
                    className={opmlStyles.dropZone}
                    data-dragging={isDragging}
                    onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    aria-label="Click or drop OPML file here"
                    onKeyDown={e => e.key === 'Enter' && fileRef.current?.click()}
                  >
                    <Upload size={28} className={opmlStyles.dropIcon} />
                    <p className={opmlStyles.dropText}>
                      {isDragging ? 'Drop file here' : 'Click to browse or drag & drop'}
                    </p>
                    <p className={opmlStyles.dropHint}>.opml or .xml files</p>
                  </div>

                  <input
                    ref={fileRef}
                    type="file"
                    accept=".opml,.xml"
                    onChange={handleFileChange}
                    className={opmlStyles.hiddenInput}
                    aria-hidden
                  />
                </>
              ) : (
                <div className={opmlStyles.importResult}>
                  <CheckCircle size={36} className={opmlStyles.successIcon} />
                  <h3 className={opmlStyles.resultTitle}>Import complete</h3>
                  <div className={opmlStyles.resultStats}>
                    <div className={opmlStyles.stat}>
                      <span className={opmlStyles.statNum}>{result.imported}</span>
                      <span className={opmlStyles.statLabel}>feeds added</span>
                    </div>
                    {result.dupes > 0 && (
                      <div className={opmlStyles.stat}>
                        <span className={opmlStyles.statNum}>{result.dupes}</span>
                        <span className={opmlStyles.statLabel}>already subscribed</span>
                      </div>
                    )}
                    {result.invalid > 0 && (
                      <div className={opmlStyles.stat} data-warn>
                        <AlertTriangle size={13} />
                        <span className={opmlStyles.statNum}>{result.invalid}</span>
                        <span className={opmlStyles.statLabel}>invalid / skipped</span>
                      </div>
                    )}
                  </div>
                  {isFetching && (
                    <div className={opmlStyles.fetchProgress}>
                      <div className={opmlStyles.fetchBar}>
                        <div
                          className={opmlStyles.fetchFill}
                          style={{ width: `${fetchProgress}%` }}
                        />
                      </div>
                      <span>Fetching articles… {fetchProgress}%</span>
                    </div>
                  )}
                  <button
                    className={opmlStyles.importAnother}
                    onClick={() => setResult(null)}
                    disabled={isFetching}
                  >
                    Import another file
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'export' && (
            <div className={opmlStyles.exportPane}>
              <p className={opmlStyles.hint}>
                Export all your subscriptions as an OPML file. Compatible with Feedly, Inoreader,
                NewsBlur, and any other RSS reader.
              </p>
              <div className={opmlStyles.exportStats}>
                <div className={opmlStyles.exportStat}>
                  <span className={opmlStyles.exportNum}>{feeds.length}</span>
                  <span className={opmlStyles.exportLabel}>feeds</span>
                </div>
                <div className={opmlStyles.exportStat}>
                  <span className={opmlStyles.exportNum}>{categories.length}</span>
                  <span className={opmlStyles.exportLabel}>categories</span>
                </div>
              </div>

              {feeds.length === 0 ? (
                <p className={opmlStyles.noFeeds}>No feeds to export yet.</p>
              ) : (
                <div className={styles.footer} style={{ borderTop: 'none', paddingTop: 0, marginTop: 'var(--space-2)' }}>
                  <button className={styles.btnSecondary} onClick={closeModal}>Cancel</button>
                  <button className={styles.btnPrimary} onClick={handleExport}>
                    <Download size={14} /> Download OPML
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
