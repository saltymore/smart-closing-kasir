'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, History, BarChart3, Plus } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/riwayat', label: 'Riwayat', icon: History },
  { href: '/closing/baru', label: 'Closing', icon: Plus, isCenter: true },
  { href: '/statistik', label: 'Statistik', icon: BarChart3 },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-navy-100 pb-[env(safe-area-inset-bottom)]"
      aria-label="Navigasi utama"
    >
      <div className="flex items-stretch justify-between max-w-md mx-auto px-2">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;

          if (item.isCenter) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center justify-center -mt-5"
                aria-label="Buat closing baru"
              >
                <span className="flex items-center justify-center w-14 h-14 rounded-2xl bg-navy-900 text-white shadow-lg shadow-navy-900/30 active:scale-95 transition-transform">
                  <Icon size={26} />
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-1 py-2.5 px-3 min-w-[64px]"
            >
              <Icon
                size={22}
                className={isActive ? 'text-navy-900' : 'text-navy-500/60'}
                strokeWidth={isActive ? 2.5 : 2}
              />
              <span
                className={`text-[11px] font-medium ${
                  isActive ? 'text-navy-900' : 'text-navy-500/60'
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
