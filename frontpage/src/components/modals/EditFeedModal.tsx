import { useState, useEffect, useRef } from 'react';
import { X, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUIStore } from '@/stores/uiStore';
import { useFeedStore, useItemStore } from '@/stores/feedStore';
import modalStyles from './Modal.module.css';
import styles from './EditFeedModal.module.css';

/**
 * Modal for renaming, re-categorising, or deleting a feed.
 * Opened by the sidebar context menu; receives the feedId via UIStore.
 */
export function EditFeedModal() {
  const { closeModal, addToast, editFeedId } = useUIStore();
  const { feeds, categories, updateFeed, removeFeed } = useFeedStore();
  const { items } = useItemStore();
  const navigate = useNavigate();
  const location = useLocation();

  const feed = feeds.find(f => f.id === editFeedId);

  const [title, setTitle]         = useState(feed?.title ?? '');
  const [categoryId, setCategoryId] = useState(feed?.categoryId ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => { titleRef.current?.focus(); }, []);

  if (!feed) return null;

  const articleCount = items.filter(i => i.feedId === feed.id).length;

  const handleSave = () => {
    if (!title.trim()) return;
    updateFeed(feed.id, {
      title: title.trim(),
      categoryId: categoryId || undefined,
    });
    addToast({ type: 'success', message: `"${title.trim()}" updated` });
    closeModal();
  };

  const handleDelete = () => {
    if (!confirmDelete) { setConfirmDelete(true); return; }

    removeFeed(feed.id);
    // Remove all items belonging to this feed
    useItemStore.getState().clearItemsForFeed(feed.id);
    addToast({ type: 'info', message: `"${feed.title}" removed` });
    closeModal();

    // Navigate away if currently viewing the deleted feed
    if (location.pathname.includes(feed.id)) {
      navigate('/dashboard', { replace: true });
    }
  };

  return (
    <div className={modalStyles.overlay} onClick={closeModal}>
      <div
        className={modalStyles.modal}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal
        aria-label="Edit feed"
      >
        {/* Header */}
        <div className={modalStyles.header}>
          <div className={modalStyles.headerLeft}>
            <Pencil size={16} className={modalStyles.headerIcon} />
            <h2 className={modalStyles.headerTitle}>Edit feed</h2>
          </div>
          <button className={modalStyles.closeBtn} onClick={closeModal} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className={modalStyles.body}>
          <div className={styles.form}>
            {/* Feed name */}
            <label className={styles.label}>
              Name
              <input
                ref={titleRef}
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className={styles.input}
                placeholder={feed.originalTitle}
                onKeyDown={e => { if (e.key === 'Enter') handleSave(); }}
              />
            </label>

            {/* Feed URL — read-only */}
            <label className={styles.label}>
              Feed URL
              <input
                type="url"
                value={feed.url}
                readOnly
                className={`${styles.input} ${styles.inputReadonly}`}
                title="Feed URL cannot be changed — remove and re-add the feed if you need a different URL"
              />
            </label>

            {/* Category */}
            <label className={styles.label}>
              Category
              <select
                className={styles.select}
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
              >
                <option value="">Uncategorized</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </label>

            {/* Article count info */}
            <p className={styles.meta}>
              {articleCount} article{articleCount !== 1 ? 's' : ''} stored locally
              {feed.lastSuccessAt && ` · last fetched ${new Date(feed.lastSuccessAt).toLocaleDateString()}`}
            </p>

            {/* Delete zone */}
            <div className={styles.dangerZone}>
              <div className={styles.dangerHeader}>
                <AlertTriangle size={14} className={styles.dangerIcon} />
                <span>Danger zone</span>
              </div>
              {confirmDelete ? (
                <div className={styles.confirmRow}>
                  <p className={styles.confirmText}>
                    Remove <strong>{feed.title}</strong> and its {articleCount} stored articles?
                    This cannot be undone.
                  </p>
                  <div className={styles.confirmBtns}>
                    <button
                      className={styles.cancelDelete}
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </button>
                    <button className={styles.deleteBtn} onClick={handleDelete}>
                      Yes, remove feed
                    </button>
                  </div>
                </div>
              ) : (
                <button className={styles.deleteBtn} onClick={handleDelete}>
                  <Trash2 size={14} /> Remove feed
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={modalStyles.footer}>
          <button className={modalStyles.btnSecondary} onClick={closeModal}>Cancel</button>
          <button
            className={modalStyles.btnPrimary}
            onClick={handleSave}
            disabled={!title.trim() || title.trim() === feed.title && categoryId === (feed.categoryId ?? '')}
          >
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
}
