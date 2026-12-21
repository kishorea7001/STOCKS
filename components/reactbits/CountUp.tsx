'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface CountUpProps {
  to: number;
  from?: number;
  duration?: number;
  separator?: string;
  suffix?: string;
  className?: string;
}

export function CountUp({
  to,
  from = 0,
  duration = 0.85,
  separator = '',
  suffix = '',
  className = '',
}: CountUpProps) {
  const [display, setDisplay] = useState<number>(to);
  const prevTargetRef = useRef<number>(from);
  const hasMountedRef = useRef<boolean>(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const startVal = hasMountedRef.current ? prevTargetRef.current : from;
    hasMountedRef.current = true;
    const startTime = performance.now();
    const durationMs = prefersReduced ? 0 : Math.max(150, duration * 1000);
    let rafId = 0;

    const tick = (now: number) => {
      const progress = durationMs === 0 ? 1 : Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (to - startVal) * eased;
      setDisplay(Number.isInteger(to) ? Math.round(current) : Number(current.toFixed(1)));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(to);
        prevTargetRef.current = to;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      prevTargetRef.current = to;
    };
  }, [to, from, duration]);

  const formatted = separator
    ? display.toString().replace(/\B(?=(\d{3})+(?!\d))/g, separator)
    : display.toString();

  return (
    <span className={`tabular-nums ${className}`}>
      {formatted}
      {suffix}
    </span>
  );
}

export default CountUp;
