import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'purple' | 'neutral';
  size?: 'sm' | 'md';
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}

export function Badge({
  children,
  variant = 'primary',
  size = 'md',
  dot = false,
  className = '',
}: BadgeProps) {
  const variantStyles = {
    primary: 'bg-[#F3F0EA] text-[#1C1917] border-[#D8D2C8]',
    success: 'bg-[#EFECE6] text-[#1C1917] border-[#D8D2C8]',
    warning: 'bg-[#FAF8F5] text-[#C84B31] border-[#C84B31]',
    danger: 'bg-[#FAF8F5] text-[#C84B31] border-[#C84B31]',
    purple: 'bg-[#F3F0EA] text-[#78716C] border-[#E2DDD5]',
    neutral: 'bg-[#F3F0EA] text-[#78716C] border-[#E2DDD5]',
  };

  const dotColors = {
    primary: 'bg-[#1C1917]',
    success: 'bg-[#1C1917]',
    warning: 'bg-[#C84B31]',
    danger: 'bg-[#C84B31]',
    purple: 'bg-[#78716C]',
    neutral: 'bg-[#78716C]',
  };

  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 gap-1.5 uppercase tracking-[0.06em]',
    md: 'text-[11px] px-2.5 py-1 gap-1.5 uppercase tracking-[0.06em]',
  };

  return (
    <span
      className={`inline-flex items-center border font-mono tabular-nums font-medium whitespace-nowrap ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {dot && (
        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />
      )}
      {children}
    </span>
  );
}

export default Badge;
