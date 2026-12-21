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
      <div className={`text-xs text-neutral-500 py-6 text-center ${className}`}>
        {emptyText}
      </div>
    );
  }

  return (
    <ul className={`space-y-2 ${className}`}>
      {items.map((item, idx) => {
        const badgeStyle =
          item.tone === 'success'
            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
            : item.tone === 'alert'
            ? 'bg-[#ff6b1a]/20 text-[#ff8a3d] border-[#ff6b1a]/45'
            : 'bg-white/10 text-neutral-200 border-white/20';

        return (
          <li
            key={item.id}
            style={{ animationDelay: `${Math.min(idx, 5) * 60}ms` }}
            className="rb-list-item flex items-center justify-between gap-3 border border-white/10 bg-[#141414] px-3.5 py-2.5 transition-colors duration-150 hover:border-[#ff6b1a]/50 hover:bg-[#181818]"
          >
            <span className="text-xs md:text-[13px] font-medium text-neutral-200 truncate">
              {item.title}
            </span>
            <span
              className={`shrink-0 text-[11px] font-mono font-bold px-2 py-0.5 border ${badgeStyle}`}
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
