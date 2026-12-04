import { Link, Navigate, useLocation } from 'react-router';
import { AuthShell } from '@/features/auth/AuthShell';
import { LoginForm } from '@/features/auth/LoginForm';
import { Spinner, Notice } from '@/components/common/Feedback';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage({ portal }) {
  const { user, status } = useAuth();
  const location = useLocation();
  const admin = portal === 'admin';
  const wanted = admin ? 'staff' : 'volunteer';
  const home = admin ? '/admin/dashboard' : '/volunteer/dashboard';
  const from = location.state?.from;

  if (status === 'loading') return <Spinner />;
  if (user?.userType === wanted) {
    // Only return to a page inside the same portal.
    const target = from?.startsWith(admin ? '/admin/' : '/volunteer/') && !from.endsWith('/login') ? from : home;
    return <Navigate to={target} replace />;
  }
  return (
    <AuthShell title={admin ? 'Administrator sign in' : 'Volunteer sign in'} description={admin ? 'For members of the organisation’s team.' : 'Check your application and open your dashboard.'}
      footer={admin ? <p><Link className="link" to="/">Back to the website</Link></p> : <p>New here? <Link className="link" to="/volunteer/register">Apply to volunteer</Link></p>}>
      {user && <Notice tone="warning" className="mb-4">You are signed in with a {user.userType} account. Signing in here switches accounts.</Notice>}
      <LoginForm portal={portal} />
    </AuthShell>
  );
}
