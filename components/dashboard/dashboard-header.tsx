'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth/context';
import { PWAInstallButton } from '@/components/pwa/pwa-install-button';
import {
  Bike as BikeIcon,
  Fuel,
  Gauge,
  TrendingUp,
  DollarSign,
  Wrench,
  FileText,
  Settings,
  LogOut,
  ChevronDown,
  Plus,
  Compass,
  Menu,
  X,
  User as UserIcon,
  BarChart3,
  ClipboardList,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DASHBOARD_ACCOUNT_NAV,
  DASHBOARD_MORE_NAV,
  DASHBOARD_PRIMARY_NAV,
  isNavActive,
} from '@/lib/navigation';

type QuickModalType = 'fuel' | 'reading' | 'expense' | 'maintenance' | 'service';

export function DashboardHeader({
  onOpenQuickModal,
}: {
  onOpenQuickModal: (type: QuickModalType) => void;
}) {
  const { user, bikes, activeBike, switchActiveBike, logout } = useAuth();
  const pathname = usePathname();
  const [bikeDropdownOpen, setBikeDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    setBikeDropdownOpen(false);
    setMoreOpen(false);
    setAccountOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBikeDropdownOpen(false);
        setMoreOpen(false);
        setAccountOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const iconByHref: Record<string, React.ComponentType<{ className?: string }>> = {
    '/dashboard': Compass,
    '/dashboard/fuel': Fuel,
    '/dashboard/readings': Gauge,
    '/dashboard/mileage': TrendingUp,
    '/dashboard/range-calculator': Gauge,
    '/dashboard/fuel-analytics': BarChart3,
    '/dashboard/expenses': DollarSign,
    '/dashboard/maintenance': Wrench,
    '/dashboard/reports': FileText,
    '/dashboard/service-history': ClipboardList,
    '/dashboard/bikes': BikeIcon,
    '/dashboard/profile': UserIcon,
    '/dashboard/settings': Settings,
  };

  const analyticsLinks = DASHBOARD_MORE_NAV.filter((l) => l.group === 'analytics');
  const garageLinks = DASHBOARD_MORE_NAV.filter((l) => l.group === 'garage');
  const isMoreActive = DASHBOARD_MORE_NAV.some((link) =>
    isNavActive(pathname, link.href, link.match)
  );

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('')
    : 'RF';

  const closeAllMenus = () => {
    setBikeDropdownOpen(false);
    setMoreOpen(false);
    setAccountOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-16">
          {/* Left Zone: Brand + Compact Bike Switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/dashboard" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
                <Fuel className="w-5 h-5 fill-slate-950" />
              </div>
              <span className="font-black text-base tracking-wider text-slate-100 hidden sm:inline">
                RIDE<span className="text-amber-400">FUEL</span>
              </span>
            </Link>

            {activeBike && (
              <>
                <span className="hidden sm:block h-5 w-px bg-slate-800 shrink-0" />
                <div className="relative min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !bikeDropdownOpen;
                      closeAllMenus();
                      setBikeDropdownOpen(next);
                    }}
                    aria-expanded={bikeDropdownOpen}
                    aria-haspopup="menu"
                    className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-500/40 hover:bg-slate-900 transition max-w-[165px] sm:max-w-[190px]"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
                    <span className="truncate">{activeBike.name}</span>
                    <ChevronDown
                      className={cn(
                        'w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform',
                        bikeDropdownOpen && 'rotate-180 text-amber-400'
                      )}
                    />
                  </button>

                  {bikeDropdownOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setBikeDropdownOpen(false)} />
                      <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-slate-800 bg-slate-900/95 backdrop-blur-xl p-2 shadow-2xl z-50">
                        <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800/80 mb-1.5">
                          Active Motorcycle
                        </div>
                        <div className="space-y-1 max-h-60 overflow-y-auto">
                          {bikes.map((b) => {
                            const selected = b.id === activeBike.id;
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => {
                                  switchActiveBike(b.id);
                                  setBikeDropdownOpen(false);
                                }}
                                className={cn(
                                  'w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs rounded-xl text-left transition',
                                  selected
                                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold'
                                    : 'text-slate-300 hover:bg-slate-800/80 border border-transparent'
                                )}
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-semibold">{b.name}</p>
                                  <p className="text-[10px] text-slate-400 truncate">
                                    {b.manufacturer} {b.model} · {b.currentOdometer.toLocaleString()} km
                                  </p>
                                </div>
                                {selected && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>

                        <div className="border-t border-slate-800/80 mt-2 pt-1.5">
                          <Link
                            href="/dashboard/bikes"
                            onClick={() => setBikeDropdownOpen(false)}
                            className="flex items-center gap-2 px-2.5 py-2 text-xs text-amber-400 hover:bg-slate-800/80 rounded-xl font-semibold transition"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Manage / Add Motorcycle</span>
                          </Link>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Center Zone: Floating Segmented Pill Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-0.5 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-1 shadow-inner"
          >
            {DASHBOARD_PRIMARY_NAV.map((link) => {
              const Icon = iconByHref[link.href];
              const isActive = isNavActive(pathname, link.href, link.match);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl transition whitespace-nowrap',
                    isActive
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                  )}
                >
                  {Icon && (
                    <Icon
                      className={cn('w-3.5 h-3.5', isActive ? 'text-amber-400' : 'text-slate-500')}
                    />
                  )}
                  <span>{link.label}</span>
                </Link>
              );
            })}

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !moreOpen;
                  closeAllMenus();
                  setMoreOpen(next);
                }}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={cn(
                  'flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl transition whitespace-nowrap border',
                  isMoreActive || moreOpen
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border-transparent'
                )}
              >
                <span>More</span>
                <ChevronDown
                  className={cn('w-3.5 h-3.5 transition-transform', moreOpen && 'rotate-180')}
                />
              </button>

              {moreOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
                  <div className="absolute right-0 mt-2.5 w-72 rounded-2xl border border-slate-800 bg-slate-900/95 backdrop-blur-xl p-2.5 shadow-2xl z-50 space-y-2.5">
                    <div>
                      <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Analytics &amp; Reports
                      </div>
                      <div className="space-y-0.5">
                        {analyticsLinks.map((link) => {
                          const Icon = iconByHref[link.href];
                          const active = isNavActive(pathname, link.href, link.match);
                          return (
                            <Link
                              key={link.href}
                              href={link.href}
                              onClick={() => setMoreOpen(false)}
                              className={cn(
                                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition',
                                active
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : 'text-slate-300 hover:bg-slate-800/80 border border-transparent'
                              )}
                            >
                              <div
                                className={cn(
                                  'w-7 h-7 rounded-lg flex items-center justify-center shrink-0',
                                  active
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-slate-800/90 text-slate-400'
                                )}
                              >
                                {Icon && <Icon className="w-3.5 h-3.5" />}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold leading-tight">{link.label}</div>
                                {link.description && (
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {link.description}
                                  </div>
                                )}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-slate-800/80 pt-2">
                      <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Garage &amp; Records
                      </div>
                      <div className="space-y-0.5">
                        {garageLinks.map((link) => {
                          const Icon = iconByHref[link.href];
                          const active = isNavActive(pathname, link.href, link.match);
                          return (
                            <Link
                              key={link.href}
                              href={link.href}
                              onClick={() => setMoreOpen(false)}
                              className={cn(
                                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition',
                                active
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : 'text-slate-300 hover:bg-slate-800/80 border border-transparent'
                              )}
                            >
                              <div
                                className={cn(
                                  'w-7 h-7 rounded-lg flex items-center justify-center shrink-0',
                                  active
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-slate-800/90 text-slate-400'
                                )}
                              >
                                {Icon && <Icon className="w-3.5 h-3.5" />}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold leading-tight">{link.label}</div>
                                {link.description && (
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {link.description}
                                  </div>
                                )}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Right Zone: Primary CTA + Consolidated Account Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />

            <button
              type="button"
              onClick={() => onOpenQuickModal('fuel')}
              className="hidden sm:inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-md shadow-amber-500/15 transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Refill</span>
            </button>

            {/* Account Dropdown */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  const next = !accountOpen;
                  closeAllMenus();
                  setAccountOpen(next);
                }}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className={cn(
                  'flex items-center gap-1.5 rounded-xl border p-1 pr-2 transition',
                  accountOpen
                    ? 'border-amber-500/40 bg-slate-900'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-700 hover:bg-slate-900'
                )}
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-700 flex items-center justify-center text-[11px] font-black text-amber-300">
                  {userInitials}
                </div>
                <ChevronDown
                  className={cn(
                    'w-3.5 h-3.5 text-slate-400 transition-transform',
                    accountOpen && 'rotate-180 text-amber-400'
                  )}
                />
              </button>

              {accountOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setAccountOpen(false)} />
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-800 bg-slate-900/95 backdrop-blur-xl p-2 shadow-2xl z-50">
                    {user && (
                      <div className="px-2.5 py-2 border-b border-slate-800/80 mb-1.5">
                        <p className="text-xs font-bold text-slate-100 truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                      </div>
                    )}

                    <div className="space-y-0.5">
                      {DASHBOARD_ACCOUNT_NAV.map((link) => {
                        const Icon = iconByHref[link.href];
                        const active = isNavActive(pathname, link.href, link.match);
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setAccountOpen(false)}
                            className={cn(
                              'flex items-center gap-2.5 px-2.5 py-2 text-xs rounded-xl transition',
                              active
                                ? 'bg-amber-500/15 text-amber-300 font-semibold'
                                : 'text-slate-300 hover:bg-slate-800/80'
                            )}
                          >
                            {Icon && <Icon className="w-4 h-4 text-slate-400" />}
                            <span>{link.label}</span>
                          </Link>
                        );
                      })}
                      <Link
                        href="/dashboard/bikes"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 px-2.5 py-2 text-xs rounded-xl text-slate-300 hover:bg-slate-800/80 transition"
                      >
                        <BikeIcon className="w-4 h-4 text-slate-400" />
                        <span>Motorcycle Garage</span>
                      </Link>
                    </div>

                    <div className="border-t border-slate-800/80 mt-1.5 pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold rounded-xl text-rose-400 hover:bg-rose-500/10 transition"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-xl border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white hover:bg-slate-800 transition"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-slate-950/95 backdrop-blur-xl px-4 py-4 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenQuickModal('fuel');
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs"
            >
              <Fuel className="w-3.5 h-3.5" /> Refill
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenQuickModal('reading');
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-semibold text-xs"
            >
              <Gauge className="w-3.5 h-3.5 text-sky-400" /> Reading
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenQuickModal('service');
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-semibold text-xs"
            >
              <Wrench className="w-3.5 h-3.5 text-amber-400" /> Service
            </button>
          </div>

          {/* Primary Navigation */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1">
              Core Tracking
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DASHBOARD_PRIMARY_NAV.map((link) => {
                const Icon = iconByHref[link.href];
                const active = isNavActive(pathname, link.href, link.match);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold border transition',
                      active
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                        : 'border-slate-800/70 bg-slate-900/50 text-slate-300 hover:bg-slate-900'
                    )}
                  >
                    {Icon && (
                      <Icon className={cn('w-4 h-4', active ? 'text-amber-400' : 'text-slate-400')} />
                    )}
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Analytics & Garage */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1">
              Analytics &amp; Garage
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DASHBOARD_MORE_NAV.map((link) => {
                const Icon = iconByHref[link.href];
                const active = isNavActive(pathname, link.href, link.match);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-2 p-2.5 rounded-xl text-xs font-medium border transition',
                      active
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 font-semibold'
                        : 'border-slate-800/70 bg-slate-900/50 text-slate-300 hover:bg-slate-900'
                    )}
                  >
                    {Icon && (
                      <Icon className={cn('w-4 h-4', active ? 'text-amber-400' : 'text-slate-400')} />
                    )}
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Account Footer */}
          <div className="border-t border-slate-800 pt-3 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3 text-slate-300">
              {DASHBOARD_ACCOUNT_NAV.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="hover:text-amber-400 font-semibold"
                >
                  {link.label.split(' ')[0]}
                </Link>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                logout();
              }}
              className="text-rose-400 font-semibold flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
