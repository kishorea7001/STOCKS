'use client';

import React from 'react';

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
  onClick,
  disabled = false,
  className = '',
}: QuickActionTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full group flex flex-col items-center justify-center py-5 px-4 border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917] hover:bg-[#EFECE6] hover:border-[#1C1917] transition-colors duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none ${className}`}
    >
      <div className="flex items-center justify-center text-[#1C1917] transition-transform duration-150 group-hover:-translate-y-0.5">
        {icon}
      </div>

      <span className="mt-2.5 text-xs font-medium tracking-tight text-center text-[#1C1917]">
        {label}
      </span>
    </button>
  );
}

export default QuickActionTile;
