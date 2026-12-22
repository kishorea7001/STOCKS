'use client';

import React from 'react';
import { Minus, Square, X } from 'lucide-react';

export interface WindowBarProps {
  title?: string;
  onMinimize?: () => void;
  onMaximize?: () => void;
  onClose?: () => void;
  className?: string;
}

export function WindowBar({
  title = 'TalkStock',
  onMinimize,
  onMaximize,
  onClose,
  className = '',
}: WindowBarProps) {
  return (
    <header
      className={`h-9 w-full bg-[#FAF8F5] text-[#78716C] flex items-center justify-between px-4 select-none text-xs border-b border-[#E2DDD5] z-30 shrink-0 ${className}`}
    >
      {/* Left: Editorial App Identity */}
      <div className="flex items-center gap-2.5">
        <span className="h-2 w-2 bg-[#1C1917]" aria-hidden="true" />
        <span className="font-[family-name:'Instrument_Serif',Georgia,serif] text-lg text-[#1C1917] leading-none">
          {title}
        </span>
        <span className="text-[#78716C] hidden sm:inline text-[10px] font-mono tabular-nums uppercase tracking-[0.12em]">
          · Warm Paper Ledger
        </span>
      </div>

      {/* Right: Minimal Window Controls */}
      <div className="flex items-center">
        <button
          type="button"
          onClick={onMinimize}
          aria-label="Minimize window"
          className="flex h-7 w-8 items-center justify-center hover:bg-[#EFECE6] text-[#78716C] hover:text-[#1C1917] transition-colors cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onMaximize}
          aria-label="Maximize window"
          className="flex h-7 w-8 items-center justify-center hover:bg-[#EFECE6] text-[#78716C] hover:text-[#1C1917] transition-colors cursor-pointer"
        >
          <Square className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close window"
          className="flex h-7 w-8 items-center justify-center hover:bg-[#1C1917] text-[#78716C] hover:text-[#FAF8F5] transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}

export default WindowBar;
