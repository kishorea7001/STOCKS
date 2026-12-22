'use client';

import React from 'react';

export interface AnimatedListItem {
  id: string;
  title: string;
  meta: string;
  tone?: 'success' | 'info' | 'alert';
}

export interface AnimatedListProps {
  items: AnimatedListItem[];
  emptyText?: string;
  className?: string;
}

export function AnimatedList({
  items,
  emptyText = 'No activity yet. Try a voice or quick command.',
  className = '',
}: AnimatedListProps) {
  if (items.length === 0) {
    return (
      <div className={`text-xs text-[#78716C] py-6 text-center border border-[#E2DDD5] bg-[#F3F0EA] ${className}`}>
        {emptyText}
      </div>
    );
  }

  return (
    <ul className={`space-y-2 ${className}`}>
      {items.map((item) => {
        const badgeStyle =
          item.tone === 'alert'
            ? 'bg-[#FAF8F5] text-[#C84B31] border-[#C84B31]'
            : item.tone === 'success'
            ? 'bg-[#EFECE6] text-[#1C1917] border-[#D8D2C8]'
            : 'bg-[#F3F0EA] text-[#78716C] border-[#E2DDD5]';

        return (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 border border-[#E2DDD5] bg-[#F3F0EA] px-3.5 py-2.5 transition-colors duration-150 hover:border-[#1C1917]"
          >
            <span className="text-xs md:text-[13px] font-medium text-[#1C1917] truncate">
              {item.title}
            </span>
            <span
              className={`shrink-0 text-[10px] font-mono tabular-nums font-medium px-2 py-0.5 border ${badgeStyle}`}
            >
              {item.meta}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default AnimatedList;
