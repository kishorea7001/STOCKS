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
    'inline-flex items-center justify-center font-medium transition-colors duration-150 select-none cursor-pointer focus:outline-none focus:border-[#1C1917] active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100';

  const variantStyles = {
    primary:
      'bg-[#1C1917] hover:bg-[#322d2a] text-[#FAF8F5] border border-[#1C1917]',
    secondary:
      'bg-[#FAF8F5] hover:bg-[#EFECE6] text-[#1C1917] border border-[#D8D2C8] hover:border-[#1C1917]',
    'soft-blue':
      'bg-[#EFECE6] hover:bg-[#E2DDD5] text-[#1C1917] border border-[#D8D2C8]',
    'soft-green':
      'bg-[#EFECE6] hover:bg-[#E2DDD5] text-[#1C1917] border border-[#D8D2C8]',
    'soft-purple':
      'bg-[#F3F0EA] hover:bg-[#EFECE6] text-[#1C1917] border border-[#E2DDD5]',
    'soft-yellow':
      'bg-[#FAF8F5] hover:bg-[#EFECE6] text-[#C84B31] border border-[#C84B31]',
    ghost:
      'bg-transparent hover:bg-[#EFECE6] text-[#78716C] hover:text-[#1C1917]',
  };

  const sizeStyles = {
    sm: 'text-xs px-3 py-1.5 min-h-[34px] gap-1.5',
    md: 'text-xs md:text-sm px-4 py-2 min-h-[38px] gap-2',
    lg: 'text-xs md:text-sm px-5 py-2.5 min-h-[42px] gap-2',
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
