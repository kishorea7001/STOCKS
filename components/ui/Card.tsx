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
      style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
      className={`bg-[#FAF8F5] border border-[#D8D2C8] transition-colors duration-200 ${
        hoverEffect ? 'hover:border-[#1C1917]' : ''
      } ${className}`}
    >
      {(title || icon || action) && (
        <div
          className={`flex items-center justify-between gap-3 px-5 pt-5 pb-3.5 md:px-7 md:pt-6 md:pb-4 border-b border-[#E2DDD5] ${
            borderHeader ? 'bg-[#EFECE6]' : ''
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className="flex h-8 w-8 items-center justify-center shrink-0 border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917]">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl md:text-[26px] leading-tight text-[#1C1917] tracking-[-0.015em]">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-[#78716C] mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={`p-5 md:p-7 ${title || icon || action ? 'pt-4 md:pt-5' : ''} ${bodyClassName}`}>
        {children}
      </div>
    </div>
  );
}

export default Card;
