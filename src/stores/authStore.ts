import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthMode, User, UserPreferences, ThemeMode } from '@/types';

const DEFAULT_PREFS: UserPreferences = {
  theme: 'system',
  defaultLayout: 'list',
  defaultSort: 'newest',
  autoRefreshInterval: 'manual',
  markReadOnScroll: false,
  sidebarOpen: true,
};

const GUEST_USER: User = {
  id: 'guest',
  email: '',
  displayName: 'Guest',
  preferences: DEFAULT_PREFS,
  createdAt: new Date(),
};

interface AuthState {
  user: User | null;
  authMode: AuthMode;
  // Actions
  enterGuestMode: () => void;
  signInMock: (email: string, name: string) => void;
  signOut: () => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  setTheme: (theme: ThemeMode) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      authMode: 'unauthenticated',

      enterGuestMode: () => {
        set({ user: GUEST_USER, authMode: 'guest' });
        applyTheme(GUEST_USER.preferences.theme);
      },

      signInMock: (email: string, name: string) => {
        const user: User = {
          id: `user-${Date.now()}`,
          email,
          displayName: name,
          preferences: DEFAULT_PREFS,
          createdAt: new Date(),
        };
        set({ user, authMode: 'authenticated' });
        applyTheme(user.preferences.theme);
      },

      signOut: () => {
        set({ user: null, authMode: 'unauthenticated' });
      },

      updatePreferences: (prefs) => {
        const { user } = get();
        if (!user) return;
        const updated = { ...user, preferences: { ...user.preferences, ...prefs } };
        set({ user: updated });
        if (prefs.theme) applyTheme(prefs.theme);
      },

      setTheme: (theme) => {
        const { user, updatePreferences } = get();
        if (user) updatePreferences({ theme });
        applyTheme(theme);
      },
    }),
    {
      name: 'frontpage-auth',
      partialize: (state) => ({
        user: state.user,
        authMode: state.authMode === 'guest' ? 'unauthenticated' : state.authMode,
      }),
    }
  )
);

// ── Theme application ─────────────────────────────────────────
function applyTheme(theme: ThemeMode) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.setAttribute('data-theme', 'dark');
  } else if (theme === 'light') {
    root.setAttribute('data-theme', 'light');
  } else {
    root.removeAttribute('data-theme');
  }
}

// Apply theme on store init (re-hydration)
const stored = useAuthStore.getState();
if (stored.user?.preferences.theme) {
  applyTheme(stored.user.preferences.theme);
}
