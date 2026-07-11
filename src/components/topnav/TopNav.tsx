import { useRef, useEffect, useState, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Search, Plus, Menu, Moon, Sun, LogOut, User } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { getInitials, getAvatarColor } from '@/utils';
import styles from './TopNav.module.css';

export function TopNav() {
  const { user, authMode, signOut, setTheme, updatePreferences } = useAuthStore();
  const { toggleSidebar, openModal, searchQuery, setSearchQuery } = useUIStore();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isDark, setIsDark] = useState(
    () => document.documentElement.getAttribute('data-theme') === 'dark'
      || (!document.documentElement.getAttribute('data-theme')
          && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );

  useEffect(() => {
    const observer = new MutationObserver(() => {
      const attr = document.documentElement.getAttribute('data-theme');
      setIsDark(attr === 'dark' || (!attr && window.matchMedia('(prefers-color-scheme: dark)').matches));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  // '/' focuses search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Live search: debounce 220 ms then push to URL — SearchView reads useSearchParams
  const handleSearchChange = useCallback((value: string) => {
    setLocalSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!value.trim()) {
      setSearchQuery('');
      // If already on /search, navigate back to feed
      if (window.location.pathname === '/search') navigate('/dashboard', { replace: true });
      return;
    }
    debounceRef.current = setTimeout(() => {
      setSearchQuery(value.trim());
      navigate('/search?q=' + encodeURIComponent(value.trim()), { replace: window.location.pathname === '/search' });
    }, 220);
  }, [navigate, setSearchQuery]);

  // Immediate submit on Enter (no extra debounce wait)
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = localSearch.trim();
    if (q) {
      setSearchQuery(q);
      navigate('/search?q=' + encodeURIComponent(q), { replace: window.location.pathname === '/search' });
    }
  };

  const handleSignOut = () => { signOut(); navigate('/'); };

  return (
    <nav className={styles.nav}>
      {/* Left */}
      <div className={styles.left}>
        <button className={styles.iconBtn} onClick={toggleSidebar} aria-label="Toggle sidebar">
          <Menu size={18} />
        </button>
        <NavLink to="/dashboard" className={styles.logo}>
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden>
            <rect width="28" height="28" rx="7" fill="var(--color-accent)" />
            <rect x="6" y="8" width="16" height="2.5" rx="1.25" fill="white" />
            <rect x="6" y="12.75" width="11" height="2.5" rx="1.25" fill="white" opacity="0.7" />
            <rect x="6" y="17.5" width="13" height="2.5" rx="1.25" fill="white" opacity="0.5" />
          </svg>
          <span className={styles.logoText}>Frontpage</span>
        </NavLink>
        <div className={styles.tabs}>
          <NavLink to="/dashboard" end className={({ isActive }) => styles.tab + (isActive ? ' ' + styles.tabActive : '')}>
            Feed
          </NavLink>
          <span className={styles.tabDisabled}>Digest</span>
          <span className={styles.tabDisabled}>Discover</span>
        </div>
      </div>

      {/* Right */}
      <div className={styles.right}>
        <form onSubmit={handleSearchSubmit} className={styles.searchForm} role="search">
          <Search size={14} className={styles.searchIcon} />
          <input
            ref={searchRef}
            type="search"
            value={localSearch}
            onChange={e => handleSearchChange(e.target.value)}
            placeholder="Search articles..."
            className={styles.searchInput}
            aria-label="Search articles"
          />
          <kbd className={styles.searchKbd}>/</kbd>
        </form>

        <button className={styles.addBtn} onClick={() => openModal('add-feed')} aria-label="Add feed" title="Add feed (g a)">
          <Plus size={16} />
        </button>

        <button className={styles.iconBtn} onClick={() => setTheme(isDark ? 'light' : 'dark')} aria-label="Toggle theme">
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <div className={styles.userMenuWrap}>
          <button className={styles.avatar} aria-label="User menu" aria-haspopup="true">
            <span className={styles.avatarFallback} style={{ backgroundColor: getAvatarColor(user?.displayName ?? 'G') }}>
              {getInitials(user?.displayName ?? 'Guest')}
            </span>
          </button>
          <div className={styles.dropdown} role="menu">
            <div className={styles.dropdownHeader}>
              <p className={styles.dropdownName}>{user?.displayName ?? 'Guest'}</p>
              {authMode === 'guest' && <p className={styles.dropdownSub}>Guest · data stored locally</p>}
              {user?.email && authMode !== 'guest' && <p className={styles.dropdownSub}>{user.email}</p>}
            </div>
            <div className={styles.dropdownDivider} />
            <button
              className={styles.dropdownItem}
              onClick={() => useUIStore.getState().openModal('opml-import')}
              role="menuitem"
            >
              Import / Export OPML
            </button>
            <button
              className={styles.dropdownItem}
              onClick={() => useUIStore.getState().openModal('keyboard-shortcuts')}
              role="menuitem"
            >
              Keyboard shortcuts <kbd className={styles.dropdownKbd}>?</kbd>
            </button>
            {/* Auto-refresh preference — only meaningful when signed in or as guest */}
            {user && (
              <label className={styles.dropdownSelect} role="menuitem">
                <span>Auto-refresh</span>
                <select
                  value={user.preferences.autoRefreshInterval}
                  onChange={(e) => {
                    const v = e.target.value;
                    updatePreferences({ autoRefreshInterval: v === 'manual' ? 'manual' : Number(v) as 15 | 30 | 60 });
                  }}
                  className={styles.dropdownSelectEl}
                  onClick={(e) => e.stopPropagation()}
                >
                  <option value="manual">Manual</option>
                  <option value="15">Every 15 min</option>
                  <option value="30">Every 30 min</option>
                  <option value="60">Every hour</option>
                </select>
              </label>
            )}
            <div className={styles.dropdownDivider} />
            {authMode === 'guest' ? (
              <NavLink to="/auth/signup" className={styles.dropdownItem} role="menuitem">
                <User size={14} /> Create account
              </NavLink>
            ) : (
              <button className={styles.dropdownItem} onClick={handleSignOut} role="menuitem">
                <LogOut size={14} /> Sign out
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
