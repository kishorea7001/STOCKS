import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | 'primary'
    | 'secondary'
    | 'soft-blue'
    | 'soft-green'
    | 'soft-purple'
    | 'soft-yellow'
    | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  fullWidth = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold transition-all duration-150 select-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ff6b1a]/30 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100';

  const variantStyles = {
    primary:
      'bg-white hover:bg-neutral-200 text-[#0a0a0a] border border-white',
    secondary:
      'bg-[#141414] hover:bg-[#1c1c1c] text-neutral-200 border border-white/15 hover:border-white/30',
    'soft-blue':
      'bg-[#ff6b1a]/15 hover:bg-[#ff6b1a]/25 text-[#ff8a3d] border border-[#ff6b1a]/35',
    'soft-green':
      'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/35',
    'soft-purple':
      'bg-white/10 hover:bg-white/15 text-white border border-white/20',
    'soft-yellow':
      'bg-[#ff6b1a]/20 hover:bg-[#ff6b1a]/30 text-[#ffb085] border border-[#ff6b1a]/40',
    ghost:
      'bg-transparent hover:bg-white/10 text-neutral-400 hover:text-white',
  };

  const sizeStyles = {
    sm: 'text-xs px-3 py-1.5 min-h-[34px] gap-1.5',
    md: 'text-xs md:text-sm px-4 py-2 min-h-[40px] gap-2',
    lg: 'text-sm px-5 py-2.5 min-h-[44px] gap-2',
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && iconPosition === 'left' && <span className="shrink-0">{icon}</span>}
      {children}
      {icon && iconPosition === 'right' && <span className="shrink-0">{icon}</span>}
    </button>
  );
}

export default Button;
