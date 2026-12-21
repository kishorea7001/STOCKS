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
  pulse = false,
  className = '',
}: BadgeProps) {
  const variantStyles = {
    primary: 'bg-[#ff6b1a]/15 text-[#ff8a3d] border-[#ff6b1a]/35',
    success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
    warning: 'bg-[#ff6b1a]/20 text-[#ffb085] border-[#ff6b1a]/45',
    danger: 'bg-rose-500/15 text-rose-400 border-rose-500/35',
    purple: 'bg-white/10 text-neutral-200 border-white/20',
    neutral: 'bg-[#181818] text-neutral-300 border-white/15',
  };

  const dotColors = {
    primary: 'bg-[#ff6b1a]',
    success: 'bg-emerald-400',
    warning: 'bg-[#ff8a3d]',
    danger: 'bg-rose-400',
    purple: 'bg-white',
    neutral: 'bg-neutral-400',
  };

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 gap-1.5',
    md: 'text-xs px-2.5 py-1 gap-2 font-medium',
  };

  return (
    <span
      className={`inline-flex items-center border font-mono font-semibold transition-colors ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {dot && (
        <span className="relative flex h-2 w-2">
          {pulse && (
            <span
              className={`absolute inline-flex h-full w-full animate-ping opacity-75 ${dotColors[variant]}`}
            />
          )}
          <span
            className={`relative inline-flex h-2 w-2 ${dotColors[variant]}`}
          />
        </span>
      )}
      {children}
    </span>
  );
}

export default Badge;
