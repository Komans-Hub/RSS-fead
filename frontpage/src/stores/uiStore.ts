import { create } from 'zustand';
import type { LayoutMode, SortMode, ModalType, Toast } from '@/types';

interface UIState {
  layout: LayoutMode;
  sort: SortMode;
  sidebarOpen: boolean;
  activeModal: ModalType;
  /** The feedId currently being edited; set before opening 'edit-feed' modal. */
  editFeedId: string | null;
  toasts: Toast[];
  searchQuery: string;

  // Actions
  setLayout: (layout: LayoutMode) => void;
  setSort: (sort: SortMode) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  openModal: (modal: ModalType) => void;
  /** Convenience: sets editFeedId then opens the edit-feed modal. */
  openEditFeed: (feedId: string) => void;
  closeModal: () => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  setSearchQuery: (q: string) => void;
}

let toastCounter = 0;

export const useUIStore = create<UIState>((set) => ({
  layout: 'list',
  sort: 'newest',
  sidebarOpen: true,
  activeModal: null,
  editFeedId: null,
  toasts: [],
  searchQuery: '',

  setLayout: (layout) => set({ layout }),
  setSort: (sort) => set({ sort }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  openModal: (activeModal) => set({ activeModal }),
  openEditFeed: (feedId) => set({ editFeedId: feedId, activeModal: 'edit-feed' }),
  closeModal: () => set({ activeModal: null, editFeedId: null }),

  addToast: (toast) => {
    const id = `toast-${++toastCounter}`;
    const duration = toast.duration ?? 4000;
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    if (duration > 0) {
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, duration);
    }
  },

  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setSearchQuery: (searchQuery) => set({ searchQuery }),
}));
