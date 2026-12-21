'use client';

import React from 'react';

export interface StarBorderProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  color?: string;
  speed?: string;
}

export function StarBorder({
  children,
  className = '',
  innerClassName = '',
  color = '#3b82f6',
  speed = '4s',
}: StarBorderProps) {
  return (
    <div
      className={`relative inline-flex overflow-hidden rounded-full p-[1.5px] ${className}`}
    >
      <div
        aria-hidden="true"
        className="rb-star-border-spin pointer-events-none absolute -inset-[120%]"
        style={{
          animationDuration: speed,
          background: `conic-gradient(from 0deg, transparent 0deg 270deg, ${color} 320deg, #a855f7 360deg)`,
        }}
      />
      <div className={`relative z-10 rounded-full ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

export default StarBorder;
