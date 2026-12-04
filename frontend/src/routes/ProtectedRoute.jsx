import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { Spinner } from '@/components/common/Feedback';

/** Sends visitors who are not signed in to the right sign-in page, remembering where they were going. */
export function ProtectedRoute({ portal = 'volunteer', children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'idle' || status === 'loading') return <Spinner label="Checking your session" />;
  if (status !== 'authenticated') return <Navigate to={`/${portal}/login`} replace state={{ from: `${location.pathname}${location.search}` }} />;
  return children ?? <Outlet />;
}
