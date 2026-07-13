import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthMode, User, UserPreferences, ThemeMode } from '@/types';

// ─────────────────────────────────────────────
//  Credential registry  (localStorage, not the Zustand store)
//
//  Kept separate from the auth store so persisted user sessions don't
//  contain raw passwords and so the registry survives a store wipe.
//
//  Security note: this is a client-side demo. We store a salted SHA-256
//  digest of the password so the plaintext never sits in localStorage,
//  but localStorage itself is not a secure credential store — any JS on
//  the page can read it. For production, replace with a real backend.
// ─────────────────────────────────────────────

const REGISTRY_KEY = 'frontpage-credentials';

interface StoredCredential {
  id: string;
  email: string;
  displayName: string;
  /** hex-encoded SHA-256(salt + ":" + password) */
  hash: string;
  salt: string;
  createdAt: string;
}

function readRegistry(): StoredCredential[] {
  try {
    const raw = localStorage.getItem(REGISTRY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeRegistry(creds: StoredCredential[]): void {
  localStorage.setItem(REGISTRY_KEY, JSON.stringify(creds));
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const buf  = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomSalt(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// ── Public auth operations ────────────────────

export type RegisterResult =
  | { ok: true;  user: StoredCredential }
  | { ok: false; error: 'email_taken' | 'invalid_email' | 'weak_password' };

export type LoginResult =
  | { ok: true;  user: StoredCredential }
  | { ok: false; error: 'not_found' | 'wrong_password' };

export async function registerUser(
  email: string,
  password: string,
  displayName: string
): Promise<RegisterResult> {
  const normalised = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalised)) {
    return { ok: false, error: 'invalid_email' };
  }
  if (password.length < 8) {
    return { ok: false, error: 'weak_password' };
  }

  const registry = readRegistry();
  if (registry.some(c => c.email === normalised)) {
    return { ok: false, error: 'email_taken' };
  }

  const salt = randomSalt();
  const hash = await hashPassword(password, salt);
  const cred: StoredCredential = {
    id:          `user-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    email:       normalised,
    displayName: displayName.trim(),
    hash,
    salt,
    createdAt:   new Date().toISOString(),
  };

  writeRegistry([...registry, cred]);
  return { ok: true, user: cred };
}

export async function loginUser(
  email: string,
  password: string
): Promise<LoginResult> {
  const normalised = email.trim().toLowerCase();
  const registry   = readRegistry();
  const cred       = registry.find(c => c.email === normalised);

  if (!cred) return { ok: false, error: 'not_found' };

  const hash = await hashPassword(password, cred.salt);
  if (hash !== cred.hash) return { ok: false, error: 'wrong_password' };

  return { ok: true, user: cred };
}

// ─────────────────────────────────────────────
//  Auth store
// ─────────────────────────────────────────────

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
  enterGuestMode:    () => void;
  signInFromCred:    (cred: StoredCredential) => void;
  signOut:           () => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  setTheme:          (theme: ThemeMode) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user:     null,
      authMode: 'unauthenticated',

      enterGuestMode: () => {
        set({ user: GUEST_USER, authMode: 'guest' });
        applyTheme(GUEST_USER.preferences.theme);
      },

      // Called after registerUser / loginUser succeeds
      signInFromCred: (cred: StoredCredential) => {
        const user: User = {
          id:           cred.id,
          email:        cred.email,
          displayName:  cred.displayName,
          preferences:  DEFAULT_PREFS,
          createdAt:    new Date(cred.createdAt),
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
        user:     state.user,
        // Don't persist guest sessions — guests start fresh each time
        authMode: state.authMode === 'guest' ? 'unauthenticated' : state.authMode,
      }),
    }
  )
);

// ── Theme application ─────────────────────────
function applyTheme(theme: ThemeMode) {
  const root = document.documentElement;
  if (theme === 'dark')  root.setAttribute('data-theme', 'dark');
  else if (theme === 'light') root.setAttribute('data-theme', 'light');
  else root.removeAttribute('data-theme');
}

// Apply persisted theme on store hydration (before React renders)
const stored = useAuthStore.getState();
if (stored.user?.preferences.theme) {
  applyTheme(stored.user.preferences.theme);
}
