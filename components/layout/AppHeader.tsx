'use client';

import React from 'react';
import Link from 'next/link';
import { Menu } from 'lucide-react';
import { BlurText } from '../reactbits/BlurText';
import { ShinyText } from '../reactbits/ShinyText';
import { PixelBrandMark } from '../landing/PixelIcons';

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
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-7 border-b border-white/10 ${className}`}
    >
      <div className="flex items-start gap-3">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Open navigation menu"
            className="md:hidden flex h-10 w-10 items-center justify-center border border-white/15 bg-[#111111] text-white mt-1 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ff6b1a] mb-1.5">
            <span className="inline-block w-1.5 h-1.5 bg-[#ff6b1a]" />
            <span>TalkStock Workspace</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-[32px] font-bold text-white tracking-tight leading-tight">
            <BlurText key={title} text={title} delayStepMs={45} />
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 font-normal mt-1.5">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Upper-right Status & Quick Navigation */}
      <div className="flex items-center gap-2.5 self-start sm:self-center">
        <Link
          href="/"
          title="Return to TalkStock Landing Page"
          className="inline-flex items-center gap-2 border border-white/15 bg-[#111111] px-3.5 py-1.5 text-xs font-semibold text-neutral-200 hover:border-[#ff6b1a]/60 hover:text-white transition-colors"
        >
          <PixelBrandMark className="h-3.5 w-3.5" />
          <ShinyText text="TalkStock Home" speed={4} />
        </Link>

        {/* Online Status Pill */}
        <div className="inline-flex items-center gap-2 border border-white/15 bg-[#111111] px-3.5 py-1.5">
          <span className="relative flex h-2 w-2 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping bg-[#ff6b1a] opacity-60" />
            <span className="relative inline-flex h-2 w-2 bg-[#ff6b1a]" />
          </span>
          <span className="text-xs font-mono font-semibold tracking-tight text-neutral-200">
            LIVE
          </span>
        </div>
      </div>
    </header>
  );
}

export default AppHeader;
