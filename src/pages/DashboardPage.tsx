import { useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TopNav } from '@/components/topnav/TopNav';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { FeedView } from '@/components/feed/FeedView';
import { SearchView } from '@/components/feed/SearchView';
import { ReaderView } from '@/components/feed/ReaderView';
import { AddFeedModal } from '@/components/modals/AddFeedModal';
import { EditFeedModal } from '@/components/modals/EditFeedModal';
import { OPMLModal } from '@/components/modals/OPMLModal';
import { KeyboardShortcutsOverlay } from '@/components/modals/KeyboardShortcutsOverlay';
import { Toasts } from '@/components/ui/Toasts';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { ShortcutHud } from '@/components/ui/ShortcutHud';
import { useUIStore } from '@/stores/uiStore';
import { useKeyboard } from '@/hooks/useKeyboard';
import { useGSequence } from '@/hooks/useGSequence';

export function DashboardPage() {
  const location       = useLocation();
  const navigate       = useNavigate();
  const [searchParams] = useSearchParams();
  const { activeModal, openModal, closeModal, setSearchQuery } = useUIStore();

  const isReader = location.pathname.startsWith('/dashboard/item/');
  const isSearch = location.pathname === '/search';

  // g-prefix two-key sequence — now in its own hook so HUD state is co-located
  const { pending: gPending, actions: gActions, dismiss: gDismiss } = useGSequence();

  // Other global shortcuts
  useKeyboard({
    '?':      () => openModal('keyboard-shortcuts'),
    'Escape': () => {
      if (activeModal) { closeModal(); return; }
      if (isReader || isSearch) navigate(-1);
    },
  });

  // Sync search query state when on /search
  useEffect(() => {
    if (isSearch) setSearchQuery(searchParams.get('q') ?? '');
  }, [isSearch, searchParams, setSearchQuery]);

  return (
    <>
      <DashboardLayout topNav={<TopNav />} sidebar={<Sidebar />}>
        {isReader
          ? <ErrorBoundary context="the article reader"><ReaderView /></ErrorBoundary>
          : isSearch
          ? <ErrorBoundary context="search results"><SearchView /></ErrorBoundary>
          : <ErrorBoundary context="the feed list"><FeedView /></ErrorBoundary>
        }
      </DashboardLayout>

      {/* Modals */}
      {activeModal === 'add-feed'           && <AddFeedModal />}
      {activeModal === 'edit-feed'          && <EditFeedModal />}
      {activeModal === 'opml-import'        && <OPMLModal />}
      {activeModal === 'keyboard-shortcuts' && <KeyboardShortcutsOverlay />}

      {/* g-sequence affordance: shows available completions while g is pending */}
      <ShortcutHud visible={gPending} actions={gActions} onDismiss={gDismiss} />

      <Toasts />
    </>
  );
}
