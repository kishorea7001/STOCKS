'use client';

import React from 'react';
import { ClickSpark } from '../reactbits/ClickSpark';

export interface QuickActionTileProps {
  label: string;
  icon: React.ReactNode;
  variant?: 'blue' | 'green' | 'purple';
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

export function QuickActionTile({
  label,
  icon,
  variant = 'blue',
  onClick,
  disabled = false,
  className = '',
}: QuickActionTileProps) {
  const variantStyles = {
    blue: {
      button:
        'bg-[#141414] border-white/10 text-[#ff6b1a] hover:bg-[#1a1a1a] hover:border-[#ff6b1a]/60',
      text: 'text-neutral-200 group-hover:text-white',
    },
    green: {
      button:
        'bg-[#141414] border-white/10 text-emerald-400 hover:bg-[#1a1a1a] hover:border-[#ff6b1a]/60',
      text: 'text-neutral-200 group-hover:text-white',
    },
    purple: {
      button:
        'bg-[#141414] border-white/10 text-white hover:bg-[#1a1a1a] hover:border-[#ff6b1a]/60',
      text: 'text-neutral-200 group-hover:text-white',
    },
  };

  const sparkColors = {
    blue: '#ff6b1a',
    green: '#ff8a3d',
    purple: '#ffffff',
  };

  const style = variantStyles[variant];

  return (
    <ClickSpark sparkColor={sparkColors[variant]} sparkCount={8} sparkRadius={18}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`w-full group flex flex-col items-center justify-center py-6 px-4 border transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none ${style.button} ${className}`}
      >
        <div className="flex items-center justify-center transition-transform duration-150 group-hover:scale-110">
          {icon}
        </div>

        <span
          className={`mt-2.5 text-xs md:text-sm font-semibold tracking-tight text-center ${style.text}`}
        >
          {label}
        </span>
      </button>
    </ClickSpark>
  );
}

export default QuickActionTile;
