export type DashboardNavItem = {
  href: string;
  label: string;
  description?: string;
  group?: 'analytics' | 'garage';
  match?: 'exact' | 'prefix';
};

export const DASHBOARD_PRIMARY_NAV: DashboardNavItem[] = [
  { href: '/dashboard', label: 'Overview', match: 'exact' },
  { href: '/dashboard/fuel', label: 'Fuel', match: 'exact' },
  { href: '/dashboard/readings', label: 'Readings' },
  { href: '/dashboard/expenses', label: 'Expenses' },
  { href: '/dashboard/maintenance', label: 'Maintenance' },
];

export const DASHBOARD_MORE_NAV: DashboardNavItem[] = [
  {
    href: '/dashboard/mileage',
    label: 'Mileage',
    description: 'Efficiency & fuel economy trends',
    group: 'analytics',
  },
  {
    href: '/dashboard/fuel-analytics',
    label: 'Fuel Analytics',
    description: 'Spend, price & refill patterns',
    group: 'analytics',
  },
  {
    href: '/dashboard/range-calculator',
    label: 'Range Calc',
    description: 'Estimate remaining ride distance',
    group: 'analytics',
  },
  {
    href: '/dashboard/reports',
    label: 'Reports',
    description: 'Monthly & yearly summaries',
    group: 'analytics',
  },
  {
    href: '/dashboard/service-history',
    label: 'Service History',
    description: 'Multi-item bills & part logs',
    group: 'garage',
  },
  {
    href: '/dashboard/bikes',
    label: 'My Bikes',
    description: 'Manage motorcycles & specs',
    group: 'garage',
  },
];

export const DASHBOARD_ACCOUNT_NAV: DashboardNavItem[] = [
  { href: '/dashboard/profile', label: 'Profile & Preferences' },
  { href: '/dashboard/settings', label: 'Settings & PWA' },
];

export function isNavActive(pathname: string, href: string, match: DashboardNavItem['match'] = 'exact'): boolean {
  if (href === '/dashboard' || match === 'exact') {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
