import React from 'react';

export interface CardProps {
  children?: React.ReactNode;
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  borderHeader?: boolean;
  className?: string;
  bodyClassName?: string;
  hoverEffect?: boolean;
}

export function Card({
  children,
  title,
  subtitle,
  icon,
  action,
  borderHeader = false,
  className = '',
  bodyClassName = '',
  hoverEffect = false,
}: CardProps) {
  return (
    <div
      className={`bg-[#111111] border border-white/10 transition-colors duration-200 ${
        hoverEffect ? 'hover:border-[#ff6b1a]/50' : ''
      } ${className}`}
    >
      {(title || icon || action) && (
        <div
          className={`flex items-center justify-between px-6 pt-6 pb-3 md:px-7 md:pt-7 md:pb-4 ${
            borderHeader ? 'border-b border-white/10 pb-4 md:pb-5' : 'border-b border-white/[0.06]'
          }`}
        >
          <div className="flex items-center gap-3">
            {icon && (
              <div className="flex items-center justify-center shrink-0 text-[#ff6b1a]">
                {icon}
              </div>
            )}
            <div>
              {title && (
                <h3 className="text-base md:text-lg font-bold text-white tracking-tight">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs md:text-sm text-neutral-400 mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={`p-6 md:p-7 ${title || icon || action ? 'pt-4 md:pt-5' : ''} ${bodyClassName}`}>
        {children}
      </div>
    </div>
  );
}

export default Card;
