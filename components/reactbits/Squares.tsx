'use client';

import React, { useEffect, useRef } from 'react';

export interface SquaresProps {
  direction?: 'right' | 'left' | 'up' | 'down' | 'diagonal';
  speed?: number;
  borderColor?: string;
  squareSize?: number;
  hoverFillColor?: string;
  className?: string;
}

export function Squares({
  direction = 'diagonal',
  speed = 0.45,
  borderColor = 'rgba(148, 163, 184, 0.16)',
  squareSize = 44,
  hoverFillColor = 'rgba(59, 130, 246, 0.14)',
  className = '',
}: SquaresProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoveredRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let offsetX = 0;
    let offsetY = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };

    resize();
    window.addEventListener('resize', resize);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      if (mouseX < 0 || mouseY < 0 || mouseX > rect.width || mouseY > rect.height) {
        hoveredRef.current = null;
        return;
      }
      const startX = Math.floor(offsetX / squareSize) * squareSize;
      const startY = Math.floor(offsetY / squareSize) * squareSize;
      hoveredRef.current = {
        x: Math.floor((mouseX + offsetX - startX) / squareSize),
        y: Math.floor((mouseY + offsetY - startY) / squareSize),
      };
    };

    window.addEventListener('mousemove', handleMouseMove);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const startX = Math.floor(offsetX / squareSize) * squareSize;
      const startY = Math.floor(offsetY / squareSize) * squareSize;

      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;

      for (let x = startX; x < w + squareSize; x += squareSize) {
        for (let y = startY; y < h + squareSize; y += squareSize) {
          const squareX = x - (offsetX % squareSize);
          const squareY = y - (offsetY % squareSize);

          const gx = Math.floor((x - startX) / squareSize);
          const gy = Math.floor((y - startY) / squareSize);
          if (hoveredRef.current && hoveredRef.current.x === gx && hoveredRef.current.y === gy) {
            ctx.fillStyle = hoverFillColor;
            ctx.fillRect(squareX, squareY, squareSize, squareSize);
          }

          ctx.strokeRect(squareX, squareY, squareSize, squareSize);
        }
      }

      if (!prefersReduced) {
        const step = Math.max(speed, 0.1);
        if (direction === 'right') offsetX = (offsetX - step + squareSize) % squareSize;
        else if (direction === 'left') offsetX = (offsetX + step) % squareSize;
        else if (direction === 'up') offsetY = (offsetY + step) % squareSize;
        else if (direction === 'down') offsetY = (offsetY - step + squareSize) % squareSize;
        else {
          offsetX = (offsetX - step + squareSize) % squareSize;
          offsetY = (offsetY - step + squareSize) % squareSize;
        }
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [direction, speed, borderColor, squareSize, hoverFillColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}

export default Squares;
