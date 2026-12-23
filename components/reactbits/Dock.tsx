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
      style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
      className={`pointer-events-auto inline-flex max-w-full overflow-x-auto touch-pan-x items-end gap-1.5 sm:gap-2 border border-[#D8D2C8] bg-[#FAF8F5] px-2 py-1.5 ${className}`}
    >
      {items.map((item, idx) => {
        const dist = hoveredIdx === null ? 99 : Math.abs(hoveredIdx - idx);
        const translateY = dist === 0 ? -4 : dist === 1 ? -2 : 0;

        return (
          <div key={item.key} className="relative flex flex-col items-center">
            {hoveredIdx === idx && (
              <span className="pointer-events-none absolute -top-8 whitespace-nowrap border border-[#1C1917] bg-[#1C1917] px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.06em] text-[#FAF8F5]">
                {item.label}
              </span>
            )}
            <button
              type="button"
              onClick={item.onClick}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              aria-label={item.label}
              style={{ transform: `translateY(${translateY}px)` }}
              className={`relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center border transition-all duration-150 cursor-pointer touch-manipulation shrink-0 ${
                item.active
                  ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]'
                  : 'bg-[#F3F0EA] text-[#78716C] border-[#E2DDD5] hover:border-[#1C1917] hover:text-[#1C1917]'
              }`}
            >
              {item.icon}
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center bg-[#C84B31] px-1 text-[9px] font-mono tabular-nums font-medium text-[#FAF8F5]">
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
