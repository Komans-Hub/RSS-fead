import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUIStore } from '@/stores/uiStore';

export interface GAction {
  key: string;
  label: string;
}

const G_ACTIONS: GAction[] = [
  { key: 'h', label: 'All Items' },
  { key: 's', label: 'Saved' },
  { key: 'a', label: 'Add feed' },
  { key: 'i', label: 'Import / Export' },
];

/**
 * Handles the two-key `g` prefix shortcut sequence.
 * Returns `pending` (true while waiting for the second key) and the
 * list of possible completions — consumed by ShortcutHud.
 */
export function useGSequence() {
  const navigate   = useNavigate();
  const { openModal } = useUIStore();
  const [pending, setPending] = useState(false);

  const dismiss = useCallback(() => setPending(false), []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.target as HTMLElement).isContentEditable) return;

      if (e.key === 'g' && !pending) {
        setPending(true);
        // Auto-dismiss after 1.8 s if no second key arrives
        timer = setTimeout(() => setPending(false), 1800);
        return;
      }

      if (pending) {
        clearTimeout(timer);
        setPending(false);
        switch (e.key) {
          case 'h': navigate('/dashboard');           break;
          case 's': navigate('/dashboard/saved');     break;
          case 'a': openModal('add-feed');            break;
          case 'i': openModal('opml-import');         break;
          // Unknown second key: silently cancel
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      clearTimeout(timer);
    };
    // `pending` must be in deps so the closure sees current state
  }, [pending, navigate, openModal]);

  return { pending, actions: G_ACTIONS, dismiss };
}
