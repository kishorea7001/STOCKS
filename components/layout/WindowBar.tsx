'use client';

import React from 'react';
import { Minus, Square, X } from 'lucide-react';
import { PixelBrandMark } from '../landing/PixelIcons';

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
      className={`h-9 w-full bg-[#0a0a0a] text-neutral-300 flex items-center justify-between px-3 select-none text-xs border-b border-white/10 z-30 shrink-0 ${className}`}
    >
      {/* Left: App Identity */}
      <div className="flex items-center gap-2">
        <div className="flex h-5 w-5 items-center justify-center bg-[#141414] border border-white/15">
          <PixelBrandMark className="h-3.5 w-3.5" />
        </div>
        <span className="font-bold text-white tracking-tight">{title}</span>
        <span className="text-neutral-500 hidden sm:inline text-[11px] font-mono">
          {'// VOICE INVENTORY OS'}
        </span>
      </div>

      {/* Right: Window Controls */}
      <div className="flex items-center">
        <button
          type="button"
          onClick={onMinimize}
          aria-label="Minimize window"
          className="flex h-7 w-9 items-center justify-center hover:bg-white/10 text-neutral-400 hover:text-white transition-colors cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onMaximize}
          aria-label="Maximize window"
          className="flex h-7 w-9 items-center justify-center hover:bg-white/10 text-neutral-400 hover:text-white transition-colors cursor-pointer"
        >
          <Square className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close window"
          className="flex h-7 w-9 items-center justify-center hover:bg-[#ff6b1a] text-neutral-400 hover:text-black transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}

export default WindowBar;
