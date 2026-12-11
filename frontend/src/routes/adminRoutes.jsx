import { Navigate } from 'react-router';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { RouteError } from './RouteError';
import { ADMIN_ITEMS } from './adminNav';
import { page as basePage } from './page';

/** Admin pages are preloaded only for signed-in staff. */
const page = (loader, props) => basePage(loader, props, 'admin');

const DETAIL = ['donations', 'volunteers', 'volunteer-applications', 'inquiries'];
const to = (path) => <Navigate to={path} replace />;

export const adminRoutes = {
  path: 'admin',
  element: <ProtectedRoute portal="admin"><RoleRoute userType="staff" /></ProtectedRoute>,
  errorElement: <RouteError />,
  children: [
    {
      ...page(() => import('@/layouts/AdminLayout')),
      children: [
        {
          errorElement: <RouteError />,
          children: [
            { index: true, element: to('/admin/dashboard') },
            ...ADMIN_ITEMS.map((item) => ({
              path: item.path,
              element: <RoleRoute permissions={item.any} />,
              children: [
                { index: true, ...page(item.loader) },
                ...(DETAIL.includes(item.path) ? [{ path: ':id', ...page(item.loader) }] : []),
              ],
            })),
            { path: 'account', ...page(() => import('@/pages/admin/AccountPage')) },
            /* Other addresses people may know these screens by. */
            { path: 'website-content', element: to('/admin/homepage') },
            { path: 'registrations', element: to('/admin/event-registrations') },
            { path: 'campaign-categories', element: to('/admin/categories') },
            { path: 'donations/verification', element: to('/admin/donations?status=Pending%20Verification') },
            { path: '*', ...page(() => import('@/pages/admin/AdminNotFoundPage')) },
          ],
        },
      ],
    },
  ],
};
