import { useEffect, useRef } from 'react';
import styles from './ShortcutHud.module.css';
import type { GAction } from '@/hooks/useGSequence';

interface ShortcutHudProps {
  /** True while the g prefix is pending */
  visible: boolean;
  actions: GAction[];
  /** Called when the user presses Escape to cancel the sequence */
  onDismiss: () => void;
}

/**
 * A small, non-intrusive HUD that appears bottom-left when the user
 * presses `g`, showing the available second-key completions.
 * Disappears automatically once the sequence resolves (or times out).
 */
export function ShortcutHud({ visible, actions, onDismiss }: ShortcutHudProps) {
  // Dismiss on Escape
  useEffect(() => {
    if (!visible) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onDismiss(); }
    };
    window.addEventListener('keydown', handler, { capture: true });
    return () => window.removeEventListener('keydown', handler, { capture: true });
  }, [visible, onDismiss]);

  return (
    <div
      className={styles.hud}
      data-visible={visible}
      role="status"
      aria-live="polite"
      aria-label={visible ? 'Press a key to navigate' : undefined}
    >
      <div className={styles.prefix}>
        <kbd className={styles.key}>g</kbd>
        <span className={styles.arrow}>→</span>
      </div>
      <div className={styles.completions}>
        {actions.map(a => (
          <span key={a.key} className={styles.completion}>
            <kbd className={styles.key}>{a.key}</kbd>
            <span className={styles.label}>{a.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
