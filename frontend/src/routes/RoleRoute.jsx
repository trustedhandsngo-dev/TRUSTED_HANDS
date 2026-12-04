import { Navigate, Outlet } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { Notice } from '@/components/common/Feedback';
import { ButtonLink } from '@/components/common/Button';

export function Denied() {
  return (
    <div className="mx-auto max-w-lg p-6">
      <h1 className="mb-3 !text-2xl">You do not have access</h1>
      <Notice tone="warning">Your role does not include this area. Ask a Super Admin if you need it.</Notice>
      <ButtonLink to="/admin/dashboard" variant="secondary" className="mt-4">Back to the dashboard</ButtonLink>
    </div>
  );
}

/**
 * Limits a branch to one kind of account and, for staff, to roles holding one of the permissions.
 * This only decides what to show; the API enforces access on every request.
 */
export function RoleRoute({ userType, permissions = [], children }) {
  const { user, can } = useAuth();
  if (userType && user?.userType !== userType) return <Navigate to={userType === 'staff' ? '/admin/login' : '/volunteer/login'} replace />;
  if (permissions.length && !can(...permissions)) return <Denied />;
  return children ?? <Outlet />;
}
