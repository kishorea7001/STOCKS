'use client';

import React from 'react';
import Link from 'next/link';
import { Menu, Layers } from 'lucide-react';

export interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  onToggleMobileMenu?: () => void;
  className?: string;
}

export function AppHeader({
  title = 'Welcome to TalkStock',
  subtitle = 'Manage your business inventory with the power of voice.',
  onToggleMobileMenu,
  className = '',
}: AppHeaderProps) {
  return (
    <header
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-7 border-b border-[#E2DDD5] ${className}`}
    >
      <div className="flex items-start gap-3">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Open navigation menu"
            className="md:hidden flex h-10 w-10 items-center justify-center border border-[#E2DDD5] bg-[#FAF8F5] text-[#1C1917] mt-1 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        <div>
          <p className="font-mono tabular-nums text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#78716C]">
            TalkStock Workspace · PostgreSQL Ledger
          </p>
          <h2 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-4xl sm:text-5xl text-[#1C1917] leading-[1.02] tracking-[-0.02em] mt-1">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[#78716C] mt-1.5">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Upper-right Status & 3D Stack Link */}
      <div className="flex items-center gap-2.5 self-start sm:self-end">
        <Link
          href="/tactile"
          title="Open 3D Tactile Card Stack"
          className="inline-flex items-center gap-1.5 border border-[#D8D2C8] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] transition-colors"
        >
          <Layers className="h-3.5 w-3.5" />
          <span>3D Deck</span>
        </Link>

        <div className="inline-flex items-center gap-2 border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#1C1917]" aria-hidden="true" />
          <span className="text-[11px] font-mono tabular-nums tracking-[0.08em] uppercase text-[#78716C]">
            Live
          </span>
        </div>
      </div>
    </header>
  );
}

export default AppHeader;
