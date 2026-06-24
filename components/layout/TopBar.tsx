'use client';

import { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';

interface TopBarProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  action?: ReactNode;
}

export function TopBar({ title, subtitle, showBack = false, action }: TopBarProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 bg-navy-950 text-white">
      <div className="max-w-md mx-auto px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-3 h-16">
          {showBack && (
            <button
              onClick={() => router.back()}
              aria-label="Kembali"
              className="flex items-center justify-center w-9 h-9 -ml-2 rounded-full active:bg-white/10"
            >
              <ChevronLeft size={22} />
            </button>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-semibold text-lg leading-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-navy-100/70 leading-tight truncate">{subtitle}</p>
            )}
          </div>
          {action}
        </div>
      </div>
    </header>
  );
}
