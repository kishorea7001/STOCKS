'use client';

import React, { useEffect, useRef } from 'react';
import rawDots from '@/data/landdots.json';

interface FloatingBadge {
  handle: string;
  initials: string;
  top: string;
  left: string;
  accent: string;
}

const FLOATING_BADGES: FloatingBadge[] = [
  { handle: '@kenji.mart', initials: 'KM', top: '48%', left: '22%', accent: '#ff7a29' },
  { handle: '@maya.stores', initials: 'MS', top: '62%', left: '56%', accent: '#f59e0b' },
  { handle: '@leo.supply', initials: 'LS', top: '38%', left: '70%', accent: '#fb923c' },
  { handle: '@diego.stock', initials: 'DS', top: '80%', left: '66%', accent: '#ea580c' },
];

export function OrangeGlobe() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dots: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i < rawDots.length; i += 2) {
      const lon = ((rawDots[i] / 10) * Math.PI) / 180;
      const lat = ((rawDots[i + 1] / 10) * Math.PI) / 180;
      dots.push({
        x: Math.cos(lat) * Math.sin(lon),
        y: Math.sin(lat),
        z: Math.cos(lat) * Math.cos(lon),
      });
    }

    let dpr = 1;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(parent.clientHeight * dpr));
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    const start = performance.now();
    const tiltRad = (14 * Math.PI) / 180;
    const cosTilt = Math.cos(tiltRad);
    const sinTilt = Math.sin(tiltRad);

    const render = (now: number) => {
      const tSec = (now - start) / 1000;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Center the large dome low so top 65% rises cleanly above horizon
      const R = Math.min(w * 0.44, 410);
      const cx = w / 2;
      const cy = h * 0.92;

      // Outer atmospheric orange halo
      const halo = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R * 1.28);
      halo.addColorStop(0, 'rgba(255, 107, 26, 0.28)');
      halo.addColorStop(0.55, 'rgba(234, 88, 12, 0.14)');
      halo.addColorStop(1, 'rgba(10, 10, 10, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // Dark sphere body with warm orange inner limb glow
      const sphereGrad = ctx.createRadialGradient(
        cx,
        cy - R * 0.55,
        R * 0.12,
        cx,
        cy,
        R
      );
      sphereGrad.addColorStop(0, '#2a1207');
      sphereGrad.addColorStop(0.58, '#170b05');
      sphereGrad.addColorStop(0.88, '#3b1808');
      sphereGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Clip dots to sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      const viewLon = prefersReduced ? -0.3 : -0.3 - tSec * 0.08;
      const cosV = Math.cos(viewLon);
      const sinV = Math.sin(viewLon);
      const dotBase = Math.max(1.0, R / 230);

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const x1 = d.x * cosV - d.z * sinV;
        const z1 = d.x * sinV + d.z * cosV;
        const y2 = d.y * cosTilt - z1 * sinTilt;
        const z2 = d.y * sinTilt + z1 * cosTilt;

        if (z2 > 0.02) {
          const px = cx + R * x1;
          const py = cy - R * y2;
          const alpha = 0.25 + 0.75 * Math.min(1, z2 * 1.15);
          ctx.fillStyle = `rgba(255, 138, 61, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px, py, dotBase * (0.65 + 0.45 * z2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Crisp warm orange horizon rim highlight
      const rimGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy);
      rimGrad.addColorStop(0, 'rgba(255, 138, 61, 0.35)');
      rimGrad.addColorStop(0.5, 'rgba(255, 107, 26, 0.92)');
      rimGrad.addColorStop(1, 'rgba(255, 138, 61, 0.3)');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, R, Math.PI * 0.98, Math.PI * 2.02);
      ctx.stroke();

      ctx.restore();

      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="relative w-full h-[360px] sm:h-[440px] md:h-[490px] overflow-hidden select-none">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Floating @handle pills matching the recording */}
      {FLOATING_BADGES.map((b) => (
        <div
          key={b.handle}
          style={{ top: b.top, left: b.left }}
          className="hidden sm:inline-flex items-center gap-2 -translate-x-1/2 -translate-y-1/2 absolute rounded-sm border border-white/15 bg-[#121212]/90 backdrop-blur-md px-2 py-1 shadow-xl"
        >
          <span
            className="flex h-6 w-6 items-center justify-center text-[10px] font-bold text-black pixel-corners"
            style={{ backgroundColor: b.accent }}
          >
            {b.initials}
          </span>
          <span className="text-[11px] font-medium text-neutral-200 pr-1">{b.handle}</span>
        </div>
      ))}
    </div>
  );
}

export default OrangeGlobe;
