'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CountUp } from '../reactbits/CountUp';

export interface StatCardProps {
  number: string | number;
  title?: string;
  linkText?: string;
  onLinkClick?: () => void;
  icon: React.ReactNode;
  variant: 'blue' | 'green' | 'purple';
  className?: string;
}

export function StatCard({
  number,
  title,
  linkText,
  onLinkClick,
  icon,
  variant,
  className = '',
}: StatCardProps) {
  const isWarning = variant === 'green' && typeof number === 'number' && number > 0;

  return (
    <div
      style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
      className={`h-full bg-[#FAF8F5] border border-[#D8D2C8] hover:border-[#1C1917] p-5 md:p-6 transition-colors duration-200 flex flex-col justify-between ${className}`}
    >
      {/* Top: Matte Icon Badge + Subtle Index Marker */}
      <div className="flex items-center justify-between">
        <div className="inline-flex h-10 w-10 items-center justify-center border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917]">
          {icon}
        </div>
        <span
          className={`h-2 w-2 rounded-full ${isWarning ? 'bg-[#C84B31]' : 'bg-[#1C1917]'}`}
          aria-hidden="true"
        />
      </div>

      {/* Bottom: Tabular Monospace Number & Label / Action */}
      <div className="mt-5 space-y-1.5">
        <p
          className={`text-4xl md:text-5xl font-medium tracking-tight leading-none font-mono tabular-nums ${
            isWarning ? 'text-[#C84B31]' : 'text-[#1C1917]'
          }`}
        >
          {typeof number === 'number' ? <CountUp to={number} /> : number}
        </p>

        {title && (
          <p className="text-[11px] uppercase tracking-[0.08em] text-[#78716C] pt-1">
            {title}
          </p>
        )}

        {linkText && (
          <button
            type="button"
            onClick={onLinkClick}
            className="group inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] hover:opacity-70 pt-1 transition-opacity cursor-pointer"
          >
            <span>{linkText.replace(/\s*→$/, '')}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default StatCard;
