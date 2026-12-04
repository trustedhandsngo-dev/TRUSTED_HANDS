import {
  Award, BarChart3, BookOpen, Building2, CalendarCheck, CalendarDays, ClipboardCheck, ClipboardList, FileBadge, FileText, FolderOpen, Gift,
  HandHeart, History, Home, Images, Inbox, Info, LayoutDashboard, ListTodo, Mail, Megaphone, Newspaper, Settings, ShieldCheck, Tags, UserCog, Users, Wallet,
} from 'lucide-react';

const item = (path, label, icon, any, loader) => ({ path, label, icon, any, loader });
export const REPORT_PERMISSIONS = ['reports.donations', 'reports.campaigns', 'reports.volunteers', 'reports.events', 'reports.inquiries', 'subscribers.manage'];

/** One table drives the sidebar, the routes and the access check for each admin screen. */
export const ADMIN_NAV = [
  { group: '', items: [item('dashboard', 'Dashboard', LayoutDashboard, ['overview.view'], () => import('@/pages/admin/DashboardPage'))] },
  { group: 'Website', items: [
    item('homepage', 'Homepage', Home, ['content.manage'], () => import('@/pages/admin/HomepagePage')),
    item('organization', 'Organization', Building2, ['organization.manage', 'finance.settings'], () => import('@/pages/admin/OrganizationPage')),
    item('about', 'About page', Info, ['organization.manage'], () => import('@/pages/admin/AboutAdminPage')),
    item('team', 'Team', Users, ['team.view', 'team.manage'], () => import('@/pages/admin/TeamPage')),
    item('pages', 'Pages and FAQ', FileText, ['content.manage'], () => import('@/pages/admin/ContentPagesPage')),
  ] },
  { group: 'Fundraising', items: [
    item('campaigns', 'Campaigns', Megaphone, ['campaigns.view'], () => import('@/pages/admin/CampaignsAdminPage')),
    item('categories', 'Categories', Tags, ['campaigns.view'], () => import('@/pages/admin/CategoriesPage')),
    item('packages', 'Giving packages', Gift, ['campaigns.view'], () => import('@/pages/admin/PackagesPage')),
    item('donations', 'Donations', Wallet, ['donations.view'], () => import('@/pages/admin/DonationsAdminPage')),
    item('receipts', 'Receipts', FileBadge, ['receipts.view'], () => import('@/pages/admin/ReceiptsPage')),
  ] },
  { group: 'Volunteers', items: [
    item('volunteers', 'Volunteers', HandHeart, ['volunteers.view'], () => import('@/pages/admin/VolunteersPage')),
    item('volunteer-applications', 'Applications', ClipboardList, ['applications.view'], () => import('@/pages/admin/ApplicationsPage')),
    item('tasks', 'Tasks', ListTodo, ['tasks.view'], () => import('@/pages/admin/TasksAdminPage')),
    item('attendance', 'Attendance', ClipboardCheck, ['attendance.view'], () => import('@/pages/admin/AttendancePage')),
  ] },
  { group: 'Events', items: [
    item('events', 'Events', CalendarDays, ['events.view'], () => import('@/pages/admin/EventsAdminPage')),
    item('event-registrations', 'Registrations', CalendarCheck, ['registrations.view'], () => import('@/pages/admin/RegistrationsPage')),
  ] },
  { group: 'Content', items: [
    item('news', 'News', Newspaper, ['news.manage'], () => import('@/pages/admin/NewsAdminPage')),
    item('gallery', 'Gallery', Images, ['gallery.manage'], () => import('@/pages/admin/GalleryAdminPage')),
    item('media', 'Media library', FolderOpen, ['media.upload', 'media.manage'], () => import('@/pages/admin/MediaPage')),
    item('library', 'Digital library', BookOpen, ['library.manage', 'library.projects'], () => import('@/pages/admin/LibraryAdminPage')),
  ] },
  { group: 'Operations', items: [
    item('inquiries', 'Inquiries', Inbox, ['inquiries.view'], () => import('@/pages/admin/InquiriesPage')),
    item('subscribers', 'Subscribers', Mail, ['subscribers.manage'], () => import('@/pages/admin/SubscribersPage')),
    item('records', 'Staff and records', Award, ['records.view', 'records.manage'], () => import('@/pages/admin/RecordsPage')),
    item('reports', 'Reports', BarChart3, REPORT_PERMISSIONS, () => import('@/pages/admin/ReportsPage')),
  ] },
  { group: 'Administration', items: [
    item('users', 'Users', UserCog, ['users.manage'], () => import('@/pages/admin/UsersPage')),
    item('roles', 'Roles', ShieldCheck, ['roles.manage', 'users.manage'], () => import('@/pages/admin/RolesPage')),
    item('settings', 'Settings', Settings, ['settings.manage', 'security.manage', 'finance.settings', 'content.manage', 'backups.manage'], () => import('@/pages/admin/SettingsPage')),
    item('audit-logs', 'Audit log', History, ['audit.view'], () => import('@/pages/admin/AuditPage')),
  ] },
];

export const ADMIN_ITEMS = ADMIN_NAV.flatMap((section) => section.items);
export const findAdminItem = (segment) => ADMIN_ITEMS.find((entry) => entry.path === segment);
