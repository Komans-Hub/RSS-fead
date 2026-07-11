import type { ReactNode } from 'react';
import { useUIStore } from '@/stores/uiStore';
import styles from './DashboardLayout.module.css';

interface DashboardLayoutProps {
  topNav: ReactNode;
  sidebar: ReactNode;
  children: ReactNode;
}

export function DashboardLayout({ topNav, sidebar, children }: DashboardLayoutProps) {
  const { sidebarOpen } = useUIStore();

  return (
    <div className={styles.root}>
      <header className={styles.topNav}>{topNav}</header>
      <div className={styles.body}>
        <aside
          className={styles.sidebar}
          data-open={sidebarOpen}
          aria-hidden={!sidebarOpen}
        >
          {sidebar}
        </aside>
        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div
            className={styles.overlay}
            onClick={() => useUIStore.getState().setSidebarOpen(false)}
            aria-hidden
          />
        )}
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
