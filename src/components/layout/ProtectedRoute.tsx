import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Allow guest users? Defaults to true */
  allowGuest?: boolean;
}

export function ProtectedRoute({ children, allowGuest = true }: ProtectedRouteProps) {
  const { authMode } = useAuthStore();
  const location = useLocation();

  if (authMode === 'unauthenticated') {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  if (!allowGuest && authMode === 'guest') {
    return <Navigate to="/auth/signin" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

/** Redirect already-authenticated users away from auth pages */
export function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { authMode } = useAuthStore();

  if (authMode !== 'unauthenticated') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
