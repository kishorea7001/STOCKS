'use client';

import React from 'react';

export interface BlurTextProps {
  text: string;
  delayStepMs?: number;
  animateBy?: 'words' | 'letters';
  className?: string;
}

export function BlurText({
  text,
  delayStepMs = 65,
  animateBy = 'words',
  className = '',
}: BlurTextProps) {
  const parts = animateBy === 'words' ? text.split(' ') : text.split('');

  return (
    <span className={`inline-flex flex-wrap ${className}`}>
      {parts.map((part, idx) => (
        <span
          key={`${part}-${idx}`}
          className="rb-blur-word inline-block"
          style={{
            animationDelay: `${idx * delayStepMs}ms`,
            marginRight: animateBy === 'words' && idx < parts.length - 1 ? '0.28em' : undefined,
          }}
        >
          {part === ' ' ? '\u00A0' : part}
        </span>
      ))}
    </span>
  );
}

export default BlurText;
