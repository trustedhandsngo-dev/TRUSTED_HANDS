export const PERMISSION_GROUPS = {
  Dashboard: { 'overview.view': 'View the dashboard' },
  Content: {
    'content.manage': 'Homepage, legal pages and navigation',
    'organization.manage': 'Organization profile and branding',
    'news.manage': 'News and articles',
    'gallery.manage': 'Gallery albums',
    'library.manage': 'All digital library documents',
    'library.projects': 'Project report documents only',
    'media.upload': 'Upload media and browse the media library',
    'media.manage': 'Edit and delete any media',
    'subscribers.manage': 'Newsletter subscribers',
  },
  Team: {
    'team.view': 'View team records', 'team.manage': 'Manage team records',
    'records.view': 'View private staff and administrative records', 'records.manage': 'Manage private staff and administrative records',
  },
  Campaigns: { 'campaigns.view': 'View campaigns', 'campaigns.manage': 'Manage campaigns and donation packages' },
  Donations: {
    'donations.view': 'View donor records and payment proof',
    'donations.verify': 'Verify or reject donations',
    'donations.manage': 'Offline donations and notes',
    'donations.reverse': 'Reverse a verified donation',
    'receipts.view': 'View and download receipts',
    'receipts.manage': 'Regenerate, resend and cancel receipts',
    'finance.settings': 'UPI, bank, receipt and tax settings',
  },
  Volunteers: {
    'volunteers.view': 'View volunteer profiles',
    'volunteers.manage': 'Edit volunteers and assignments',
    'applications.view': 'View applications',
    'applications.review': 'Review, approve and reject applications',
    'tasks.view': 'View tasks',
    'tasks.manage': 'Manage tasks',
    'attendance.view': 'View attendance',
    'attendance.manage': 'Record attendance',
  },
  Events: {
    'events.view': 'View events',
    'events.manage': 'Manage events',
    'registrations.view': 'View participants',
    'registrations.manage': 'Manage registrations and event attendance',
  },
  Inquiries: { 'inquiries.view': 'View inquiries', 'inquiries.manage': 'Respond to and assign inquiries' },
  Reports: {
    'reports.donations': 'Donation reports',
    'reports.campaigns': 'Campaign reports',
    'reports.volunteers': 'Volunteer and attendance reports',
    'reports.events': 'Event reports',
    'reports.inquiries': 'Inquiry reports',
  },
  Administration: {
    'users.manage': 'Admin accounts',
    'roles.manage': 'Roles and permissions',
    'settings.manage': 'Website, SEO and notification settings',
    'security.manage': 'Security settings',
    'audit.view': 'Audit logs',
    'backups.manage': 'Backups',
  },
};

export const ALL_PERMISSIONS = Object.values(PERMISSION_GROUPS).flatMap((g) => Object.keys(g));

/** Permissions that only the Super Admin role can ever hold. */
export const RESERVED_PERMISSIONS = [
  'users.manage', 'roles.manage', 'security.manage', 'backups.manage', 'finance.settings', 'donations.reverse',
];

export const SUPER_ADMIN = 'super-admin';

export const DEFAULT_ROLES = [
  { key: SUPER_ADMIN, name: 'Super Admin', description: 'Complete access', permissions: ['*'] },
  {
    key: 'project-manager',
    name: 'Project Manager',
    description: 'Campaigns, projects, events and related reports',
    permissions: [
      'overview.view', 'campaigns.view', 'campaigns.manage', 'events.view', 'events.manage',
      'registrations.view', 'registrations.manage', 'news.manage', 'gallery.manage', 'library.projects',
      'media.upload', 'reports.campaigns', 'reports.donations', 'reports.events',
    ],
  },
  {
    key: 'volunteer-coordinator',
    name: 'Volunteer Coordinator',
    description: 'Volunteers, applications, tasks and attendance',
    permissions: [
      'overview.view', 'volunteers.view', 'volunteers.manage', 'applications.view', 'applications.review',
      'tasks.view', 'tasks.manage', 'attendance.view', 'attendance.manage', 'events.view',
      'registrations.view', 'campaigns.view', 'reports.volunteers', 'media.upload',
    ],
  },
  {
    key: 'hr',
    name: 'HR',
    description: 'Team records, inquiries and permitted volunteer information',
    permissions: [
      'overview.view', 'team.view', 'team.manage', 'records.view', 'records.manage', 'inquiries.view', 'inquiries.manage',
      'volunteers.view', 'applications.view', 'reports.volunteers', 'reports.inquiries', 'media.upload',
    ],
  },
];

export function hasPermission(user, permission) {
  const granted = user?.role?.permissions ?? [];
  return granted.includes('*') || granted.includes(permission);
}
export const hasAny = (user, ...permissions) => permissions.some((p) => hasPermission(user, p));
