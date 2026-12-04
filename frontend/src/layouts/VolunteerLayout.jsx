import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useDispatch } from 'react-redux';
import { LogOut } from 'lucide-react';
import { logout } from '@/store/slices/authSlice';
import { useVolunteer } from '@/features/volunteers/useVolunteer';
import { ApplicationStatus } from '@/features/volunteers/ApplicationStatus';
import { ErrorDisplay, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { Button } from '@/components/common/Button';
import { Seo } from '@/components/common/Seo';
import { useAuth } from '@/hooks/useAuth';

const NAV = [['', 'Overview'], ['tasks', 'Tasks'], ['events', 'Events'], ['activity', 'Activity'], ['certificates', 'Certificates'], ['profile', 'Profile'], ['donations', 'Donations'], ['security', 'Security']];
/** Pages that stay available to applicants who are not yet approved. */
const ALWAYS = ['donations', 'security'];

export default function VolunteerLayout() {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { data, status, error, reload } = useVolunteer();
  const { pathname } = useLocation();
  const section = pathname.split('/')[3] ?? '';
  useEffect(() => { reload(); }, [reload, user._id]);

  const nav = data?.approved ? NAV : NAV.filter(([key]) => !key || ALWAYS.includes(key));
  let content;
  if (status === 'failed') content = <ErrorDisplay error={error} onRetry={reload} />;
  else if (!data) content = <LoadingSkeleton variant="rows" count={5} />;
  else if (!data.approved && !ALWAYS.includes(section)) content = <ApplicationStatus data={data} onChange={reload} />;
  else content = <Outlet />;

  return (
    <>
      <Seo title="Volunteer dashboard" noindex />
      <div className="border-b border-line bg-tint">
        <div className="container-page flex flex-wrap items-end justify-between gap-3 pt-7 pb-4">
          <div className="min-w-0"><h1 className="!text-3xl">Hello, {user.name.split(' ')[0]}</h1><p className="text-sm break-all text-muted">{user.email}</p></div>
          <Button variant="secondary" size="sm" icon={LogOut} onClick={() => dispatch(logout())}>Sign out</Button>
        </div>
        <nav aria-label="Dashboard" className="container-page">
          <ul className="-mb-px flex flex-wrap gap-x-1">
            {nav.map(([key, label]) => (
              <li key={label}><NavLink to={`/volunteer/dashboard${key ? `/${key}` : ''}`} end className={({ isActive }) => `block min-h-11 border-b-3 px-3 py-2.5 text-sm font-semibold ${isActive ? 'border-primary text-primary' : 'border-transparent hover:border-primary/30'}`}>{label}</NavLink></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="container-page py-8">
        {data && !data.emailVerified && section !== 'security' && <Notice tone="warning" className="mb-6">Please confirm your email address. <NavLink to="/volunteer/dashboard/security" className="link">Send the link again</NavLink>.</Notice>}
        {content}
      </div>
    </>
  );
}
