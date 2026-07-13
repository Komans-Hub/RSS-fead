import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useUIStore } from '@/stores/uiStore';
import styles from './AppShell.module.css';

export function AppShell() {
  const { sidebarOpen, setSidebarOpen } = useUIStore();

  // Close sidebar on narrow screens when navigating
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const handler = (e: MediaQueryListEvent) => {
      if (e.matches) setSidebarOpen(false);
    };
    if (mq.matches) setSidebarOpen(false);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [setSidebarOpen]);

  return (
    <div className={styles.shell} data-sidebar={sidebarOpen ? 'open' : 'closed'}>
      {/* TopNav, Sidebar, and MainContent are composed by page-level routes */}
      <Outlet />
    </div>
  );
}
