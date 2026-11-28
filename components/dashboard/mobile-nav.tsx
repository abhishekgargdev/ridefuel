'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, Fuel, DollarSign, Wrench, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isNavActive } from '@/lib/navigation';

export function MobileNav({
  onOpenQuickAction,
}: {
  onOpenQuickAction: () => void;
}) {
  const pathname = usePathname();

  const items = [
    { href: '/dashboard', label: 'Overview', icon: Compass, match: 'exact' as const },
    { href: '/dashboard/fuel', label: 'Fuel', icon: Fuel, match: 'exact' as const },
  ];

  const rightItems = [
    { href: '/dashboard/expenses', label: 'Expenses', icon: DollarSign, match: 'prefix' as const },
    { href: '/dashboard/maintenance', label: 'Service', icon: Wrench, match: 'prefix' as const },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-xl px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {items.map((item) => {
          const active = isNavActive(pathname, item.href, item.match);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center px-3 py-1.5 rounded-xl transition min-w-[60px]',
                active ? 'bg-amber-500/15 text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] mt-1">{item.label}</span>
            </Link>
          );
        })}

        {/* Center Quick Action Floating Action Hub */}
        <button
          type="button"
          onClick={onOpenQuickAction}
          className="flex flex-col items-center justify-center -mt-5"
          aria-label="Quick log"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/30 active:scale-95 transition-transform">
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </div>
          <span className="text-[10px] text-amber-400 font-bold mt-0.5">Quick Log</span>
        </button>

        {rightItems.map((item) => {
          const active = isNavActive(pathname, item.href, item.match);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center px-3 py-1.5 rounded-xl transition min-w-[60px]',
                active ? 'bg-amber-500/15 text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] mt-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
