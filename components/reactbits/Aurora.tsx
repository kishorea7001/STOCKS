'use client';

import React, { useEffect, useRef } from 'react';

export interface AuroraProps {
  className?: string;
  colorStops?: [string, string, string];
  speed?: number;
  opacity?: number;
}

export function Aurora({
  className = '',
  colorStops = ['#3b82f6', '#6366f1', '#0ea5e9'],
  speed = 0.6,
  opacity = 0.28,
}: AuroraProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let t = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(parent.clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : canvas.width;
      const h = parent ? parent.clientHeight : canvas.height;
      ctx.clearRect(0, 0, w, h);

      const blobs = [
        {
          x: w * (0.22 + 0.12 * Math.sin(t * 0.7)),
          y: h * (0.18 + 0.08 * Math.cos(t * 0.5)),
          r: Math.max(w, h) * 0.48,
          color: colorStops[0],
        },
        {
          x: w * (0.78 + 0.1 * Math.cos(t * 0.6)),
          y: h * (0.3 + 0.1 * Math.sin(t * 0.8)),
          r: Math.max(w, h) * 0.44,
          color: colorStops[1],
        },
        {
          x: w * (0.5 + 0.14 * Math.sin(t * 0.4 + 1.5)),
          y: h * (0.78 + 0.08 * Math.cos(t * 0.6)),
          r: Math.max(w, h) * 0.46,
          color: colorStops[2],
        },
      ];

      ctx.globalAlpha = opacity;
      for (const b of blobs) {
        const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        grad.addColorStop(0, b.color);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      if (!prefersReduced) {
        t += 0.008 * speed;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [colorStops, speed, opacity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}

export default Aurora;
