'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SpotlightCard } from '../reactbits/SpotlightCard';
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
  const variantStyles = {
    blue: {
      card: 'bg-[#111111] border-white/10 hover:border-[#ff6b1a]/60',
      iconWrapper: 'bg-[#ff6b1a]/15 text-[#ff6b1a] border border-[#ff6b1a]/30',
      text: 'text-neutral-400',
      link: 'text-[#ff8a3d] hover:text-white',
      spotlight: 'rgba(255, 107, 26, 0.18)',
      accentDot: 'bg-[#ff6b1a]',
    },
    green: {
      card: 'bg-[#111111] border-white/10 hover:border-[#ff6b1a]/60',
      iconWrapper: 'bg-[#ff6b1a]/15 text-[#ff8a3d] border border-[#ff6b1a]/30',
      text: 'text-neutral-400',
      link: 'text-[#ff8a3d] hover:text-white',
      spotlight: 'rgba(255, 138, 61, 0.16)',
      accentDot: 'bg-emerald-400',
    },
    purple: {
      card: 'bg-[#111111] border-white/10 hover:border-[#ff6b1a]/60',
      iconWrapper: 'bg-white/10 text-white border border-white/20',
      text: 'text-neutral-400',
      link: 'text-[#ff8a3d] hover:text-white',
      spotlight: 'rgba(255, 107, 26, 0.16)',
      accentDot: 'bg-white',
    },
  };

  const style = variantStyles[variant];

  return (
    <SpotlightCard
      spotlightColor={style.spotlight}
      className={`h-full border p-6 md:p-7 transition-all duration-200 cursor-default ${style.card} ${className}`}
    >
      {/* Top: Icon + Pixel Marker */}
      <div className="flex items-center justify-between">
        <div
          className={`inline-flex h-11 w-11 items-center justify-center ${style.iconWrapper}`}
        >
          {icon}
        </div>
        <span className={`w-2 h-2 ${style.accentDot}`} />
      </div>

      {/* Bottom: Large Number and Title / Action */}
      <div className="mt-6 space-y-1.5">
        <p className="text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-none font-mono">
          {typeof number === 'number' ? <CountUp to={number} /> : number}
        </p>

        {title && (
          <p className={`text-xs md:text-sm font-medium tracking-tight pt-1 ${style.text}`}>
            {title}
          </p>
        )}

        {linkText && (
          <button
            type="button"
            onClick={onLinkClick}
            className={`group inline-flex items-center gap-1.5 text-xs md:text-sm font-semibold tracking-tight pt-1 transition-colors cursor-pointer ${style.link}`}
          >
            <span>{linkText}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
          </button>
        )}
      </div>
    </SpotlightCard>
  );
}

export default StatCard;
