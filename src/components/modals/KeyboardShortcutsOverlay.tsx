import { X } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { useKeyboard } from '@/hooks/useKeyboard';
import styles from './KeyboardShortcutsOverlay.module.css';

interface Shortcut {
  keys: string[];   // rendered as individual <kbd> elements
  label: string;
}

interface Section {
  heading: string;
  shortcuts: Shortcut[];
}

const SECTIONS: Section[] = [
  {
    heading: 'Navigation',
    shortcuts: [
      { keys: ['j'],      label: 'Next article' },
      { keys: ['k'],      label: 'Previous article' },
      { keys: ['g', 'h'], label: 'Go to All Items' },
      { keys: ['g', 's'], label: 'Go to Saved' },
      { keys: ['/'],      label: 'Focus search' },
      { keys: ['Esc'],    label: 'Close / go back' },
    ],
  },
  {
    heading: 'Article actions',
    shortcuts: [
      { keys: ['Enter'],  label: 'Open article' },
      { keys: ['o'],      label: 'Open original URL' },
      { keys: ['s'],      label: 'Toggle bookmark' },
      { keys: ['m'],      label: 'Toggle read / unread' },
    ],
  },
  {
    heading: 'Feed management',
    shortcuts: [
      { keys: ['r'],      label: 'Refresh current view' },
      { keys: ['g', 'a'], label: 'Add feed' },
      { keys: ['g', 'i'], label: 'Import / Export OPML' },
    ],
  },
  {
    heading: 'App',
    shortcuts: [
      { keys: ['?'],      label: 'Show this overlay' },
    ],
  },
];

export function KeyboardShortcutsOverlay() {
  const { activeModal, closeModal } = useUIStore();
  const isOpen = activeModal === 'keyboard-shortcuts';

  useKeyboard({ Escape: closeModal }, isOpen);

  if (!isOpen) return null;

  return (
    <div
      className={styles.backdrop}
      onClick={closeModal}
      role="dialog"
      aria-modal
      aria-label="Keyboard shortcuts"
    >
      <div className={styles.panel} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Keyboard shortcuts</h2>
          <button className={styles.closeBtn} onClick={closeModal} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className={styles.sections}>
          {SECTIONS.map(section => (
            <div key={section.heading} className={styles.section}>
              <h3 className={styles.sectionHeading}>{section.heading}</h3>
              {section.shortcuts.map(s => (
                <div key={s.keys.join('+')} className={styles.row}>
                  <span className={styles.label}>{s.label}</span>
                  <div className={styles.keys}>
                    {s.keys.map((k, i) => (
                      <span key={i} className={styles.keyGroup}>
                        <kbd className={styles.kbd}>{k}</kbd>
                        {/* Between keys of a sequence, show a dim separator */}
                        {i < s.keys.length - 1 && (
                          <span className={styles.seq} aria-hidden>then</span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
