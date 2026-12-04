import { Navigate } from 'react-router';
import PublicLayout from '@/layouts/PublicLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { RouteError } from './RouteError';
import { Spinner } from '@/components/common/Feedback';
import { page } from './page';
import { adminRoutes } from './adminRoutes';

const legal = ['privacy-policy', 'terms', 'donation-policy', 'refund-policy', 'volunteer-guidelines', 'disclaimer', 'faq'];

export const routes = [
  {
    errorElement: <RouteError />,
    HydrateFallback: () => <Spinner />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          {
            errorElement: <RouteError />,
            children: [
              { index: true, ...page(() => import('@/pages/public/HomePage')) },
              { path: 'about', ...page(() => import('@/pages/public/AboutPage')) },
              { path: 'donate', ...page(() => import('@/pages/public/DonatePage')) },
              { path: 'donate/confirmation', ...page(() => import('@/pages/public/DonationStatusPage')) },
              { path: 'donate/receipt/:receiptNumber?', ...page(() => import('@/pages/public/ReceiptVerifyPage')) },
              { path: 'campaigns', ...page(() => import('@/pages/public/CampaignsPage')) },
              { path: 'campaigns/:slug', ...page(() => import('@/pages/public/CampaignDetailPage')) },
              { path: 'volunteer', ...page(() => import('@/pages/public/VolunteerPage')) },
              { path: 'volunteer/register', ...page(() => import('@/pages/public/VolunteerRegisterPage')) },
              { path: 'volunteer/login', ...page(() => import('@/pages/auth/LoginPage'), { portal: 'volunteer' }) },
              {
                path: 'volunteer/dashboard',
                element: <ProtectedRoute portal="volunteer"><RoleRoute userType="volunteer" /></ProtectedRoute>,
                children: [
                  {
                    ...page(() => import('@/layouts/VolunteerLayout')),
                    children: [
                      { index: true, ...page(() => import('@/pages/volunteer/OverviewPage')) },
                      { path: 'tasks', ...page(() => import('@/pages/volunteer/TasksPage')) },
                      { path: 'events', ...page(() => import('@/pages/volunteer/EventsPage')) },
                      { path: 'activity', ...page(() => import('@/pages/volunteer/ActivityPage')) },
                      { path: 'certificates', ...page(() => import('@/pages/volunteer/CertificatesPage')) },
                      { path: 'profile', ...page(() => import('@/pages/volunteer/ProfilePage')) },
                      { path: 'donations', ...page(() => import('@/pages/volunteer/DonationsPage')) },
                      { path: 'security', ...page(() => import('@/pages/volunteer/SecurityPage')) },
                    ],
                  },
                ],
              },
              { path: 'events', ...page(() => import('@/pages/public/EventsPage')) },
              { path: 'events/feedback', ...page(() => import('@/pages/public/EventFeedbackPage')) },
              { path: 'events/:slug', ...page(() => import('@/pages/public/EventDetailPage')) },
              { path: 'events/:slug/register', ...page(() => import('@/pages/public/EventDetailPage')) },
              { path: 'news', ...page(() => import('@/pages/public/NewsPage')) },
              { path: 'news/:slug', ...page(() => import('@/pages/public/NewsDetailPage')) },
              { path: 'gallery', ...page(() => import('@/pages/public/GalleryPage')) },
              { path: 'gallery/:slug', ...page(() => import('@/pages/public/AlbumPage')) },
              { path: 'library', ...page(() => import('@/pages/public/LibraryPage')) },
              { path: 'contact', ...page(() => import('@/pages/public/ContactPage')) },
              ...legal.map((path) => ({ path, ...page(() => import('@/pages/public/ContentPage')) })),
              { path: 'pages/:slug', ...page(() => import('@/pages/public/ContentPage')) },
              { path: 'unsubscribe', ...page(() => import('@/pages/public/UnsubscribePage')) },
              { path: 'forgot-password', ...page(() => import('@/pages/auth/ForgotPasswordPage')) },
              { path: 'reset-password', ...page(() => import('@/pages/auth/ResetPasswordPage')) },
              { path: 'verify-email', ...page(() => import('@/pages/auth/VerifyEmailPage')) },
              { path: 'admin/login', ...page(() => import('@/pages/auth/LoginPage'), { portal: 'admin' }) },
              { path: 'admin/setup', ...page(() => import('@/pages/auth/AdminSetupPage')) },
              { path: 'login', element: <Navigate to="/volunteer/login" replace /> },
              { path: '*', ...page(() => import('@/pages/public/NotFoundPage')) },
            ],
          },
        ],
      },
      adminRoutes,
    ],
  },
];
