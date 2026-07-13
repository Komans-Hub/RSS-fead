import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute, PublicOnlyRoute } from '@/components/layout/ProtectedRoute';
import { LandingPage } from '@/pages/LandingPage';
import { SignInPage, SignUpPage } from '@/pages/AuthPages';
import { DashboardPage } from '@/pages/DashboardPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth/signin" element={<PublicOnlyRoute><SignInPage /></PublicOnlyRoute>} />
        <Route path="/auth/signup" element={<PublicOnlyRoute><SignUpPage /></PublicOnlyRoute>} />

        {/* Protected — all handled by DashboardPage which renders the right sub-view */}
        <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
          <Route path="/dashboard"                          element={<DashboardPage />} />
          <Route path="/dashboard/saved"                    element={<DashboardPage />} />
          <Route path="/dashboard/category/:categoryId"     element={<DashboardPage />} />
          <Route path="/dashboard/feed/:feedId"             element={<DashboardPage />} />
          <Route path="/dashboard/item/:itemId"             element={<DashboardPage />} />
          <Route path="/search"                             element={<DashboardPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
