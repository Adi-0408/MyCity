export const ROLE_META = {
  super_admin: {
    label: 'Admin',
    badgeClass: 'bg-[#1B0642] text-[#FAF7FF]',
    description: 'Full platform control.',
  },
};

export const ADMIN_MODULES = [
  { key: 'dashboard', path: '/admin', label: 'Dashboard', group: 'daily', roles: ['super_admin'] },
  { key: 'approvals', path: '/admin/approvals', label: 'Paid Submissions', group: 'daily', roles: ['super_admin'] },
  { key: 'ads', path: '/admin/ads', label: 'Job & Business Ads', group: 'daily', roles: ['super_admin'] },
  { key: 'providers', path: '/admin/providers', label: 'Providers Directory', group: 'ops', roles: ['super_admin'] },
  { key: 'categories', path: '/admin/categories', label: 'Services & Forms', group: 'setup', roles: ['super_admin'] },
  { key: 'card-order', path: '/admin/card-order', label: 'Arrange Cards', group: 'setup', roles: ['super_admin'] },
  { key: 'locations', path: '/admin/locations', label: 'Locations Tree', group: 'setup', roles: ['super_admin'] },
  { key: 'customers', path: '/admin/customers', label: 'Customers', group: 'ops', roles: ['super_admin'] },
  { key: 'payments', path: '/admin/payments', label: 'Pricing & Payments', group: 'finance', roles: ['super_admin'] },
  { key: 'reports', path: '/admin/reports', label: 'Reports & Call Logs', group: 'finance', roles: ['super_admin'] },
];

export function canAccessModule(role, moduleKey) {
  const mod = ADMIN_MODULES.find((m) => m.key === moduleKey);
  if (!mod) return false;
  return mod.roles.includes(role);
}

export function canViewAadhaar(role) {
  return role === 'super_admin';
}
