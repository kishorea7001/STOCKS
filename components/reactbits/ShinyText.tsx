'use client';

import React from 'react';

export interface ShinyTextProps {
  text: string;
  disabled?: boolean;
  speed?: number;
  className?: string;
}

export function ShinyText({
  text,
  disabled = false,
  speed = 4,
  className = '',
}: ShinyTextProps) {
  return (
    <span
      className={`inline-block ${disabled ? '' : 'rb-shiny-text'} ${className}`}
      style={disabled ? undefined : { animationDuration: `${speed}s` }}
    >
      {text}
    </span>
  );
}

export default ShinyText;
