'use client';

import React, { useMemo } from 'react';

const PALETTE = [
  'rgba(10, 10, 10, 0.95)',
  'rgba(40, 18, 8, 0.85)',
  'rgba(124, 45, 18, 0.72)',
  'rgba(194, 65, 12, 0.78)',
  'rgba(234, 88, 12, 0.85)',
  'rgba(249, 115, 22, 0.9)',
  'rgba(251, 146, 60, 0.75)',
];

export function PixelMosaicBackdrop() {
  const blocks = useMemo(() => {
    const cols = 36;
    const rows = 9;
    const out: { key: string; color: string }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Deterministic pseudo-random warm fire distribution heavier toward bottom
        const heat = (r / (rows - 1)) * 0.75 + (((c * 37 + r * 17) % 13) / 13) * 0.45;
        const idx = Math.min(PALETTE.length - 1, Math.max(0, Math.floor(heat * (PALETTE.length - 1))));
        out.push({ key: `${r}-${c}`, color: PALETTE[idx] });
      }
    }
    return out;
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-44 sm:h-56 grid grid-cols-[repeat(18,minmax(0,1fr))] sm:grid-cols-[repeat(36,minmax(0,1fr))] opacity-85 [mask-image:linear-gradient(to_top,black_45%,transparent_100%)]"
    >
      {blocks.map((b) => (
        <div key={b.key} style={{ backgroundColor: b.color }} className="w-full h-full" />
      ))}
    </div>
  );
}

export default PixelMosaicBackdrop;
