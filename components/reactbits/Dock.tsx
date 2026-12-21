'use client';

import React, { useState } from 'react';

export interface DockItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  badge?: number;
  onClick: () => void;
}

export interface DockProps {
  items: DockItem[];
  className?: string;
}

export function Dock({ items, className = '' }: DockProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <nav
      aria-label="Quick Dock Navigation"
      className={`pointer-events-auto inline-flex items-end gap-1.5 sm:gap-2 border border-white/15 bg-[#0f0f0f]/95 backdrop-blur-xl px-2.5 py-2 shadow-[0_16px_44px_rgba(0,0,0,0.65)] ${className}`}
    >
      {items.map((item, idx) => {
        const dist = hoveredIdx === null ? 99 : Math.abs(hoveredIdx - idx);
        const scale = dist === 0 ? 1.22 : dist === 1 ? 1.08 : 1;
        const translateY = dist === 0 ? -6 : dist === 1 ? -2 : 0;

        return (
          <div key={item.key} className="relative flex flex-col items-center">
            {hoveredIdx === idx && (
              <span className="pointer-events-none absolute -top-8 whitespace-nowrap border border-white/15 bg-[#141414] px-2 py-0.5 text-[11px] font-semibold text-white shadow-md">
                {item.label}
              </span>
            )}
            <button
              type="button"
              onClick={item.onClick}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              aria-label={item.label}
              style={{
                transform: `translateY(${translateY}px) scale(${scale})`,
              }}
              className={`relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center border transition-all duration-150 cursor-pointer ${
                item.active
                  ? 'bg-white text-[#0a0a0a] border-white'
                  : 'bg-[#161616] text-neutral-300 border-white/10 hover:border-[#ff6b1a] hover:text-[#ff6b1a]'
              }`}
            >
              {item.icon}
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center bg-[#ff6b1a] px-1 text-[10px] font-mono font-bold text-black">
                  {item.badge}
                </span>
              )}
            </button>
          </div>
        );
      })}
    </nav>
  );
}

export default Dock;
