'use client';

import React from 'react';
import { BarChart2, ChevronDown } from 'lucide-react';

interface DataPoint {
  day: string;
  value: number;
}

const chartData: DataPoint[] = [
  { day: 'Mon', value: 45 },
  { day: 'Tue', value: 75 },
  { day: 'Wed', value: 95 },
  { day: 'Thu', value: 80 },
  { day: 'Fri', value: 50 },
  { day: 'Sat', value: 62 },
  { day: 'Sun', value: 88 },
];

function generateSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  let path = `M ${points[0].x} ${points[0].y}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];

    const cp1x = p1.x + (p2.x - p0.x) / 5.5;
    const cp1y = p1.y + (p2.y - p0.y) / 5.5;
    const cp2x = p2.x - (p3.x - p1.x) / 5.5;
    const cp2y = p2.y - (p3.y - p1.y) / 5.5;

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return path;
}

export function DashboardOverviewCard({ className = '' }: { className?: string }) {
  const svgWidth = 700;
  const startX = 55;
  const endX = 665;
  const baselineY = 175;
  const midY = 100;
  const topY = 25;
  const chartHeightRange = baselineY - topY;
  const stepX = (endX - startX) / (chartData.length - 1);

  const points = chartData.map((d, index) => {
    const x = startX + index * stepX;
    const y = baselineY - (d.value / 100) * chartHeightRange;
    return { x, y, ...d };
  });

  const smoothCurve = generateSmoothPath(points);
  const areaPath = `${smoothCurve} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`;

  return (
    <section aria-label="Dashboard Overview" className={className}>
      <div className="h-full bg-[#111111] border border-white/10 p-6 md:p-7">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 md:pb-6 border-b border-white/[0.06] mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center bg-[#ff6b1a]/15 border border-[#ff6b1a]/30 text-[#ff6b1a]">
              <BarChart2 className="h-5 w-5" />
            </div>
            <h3 className="text-base md:text-lg font-bold text-white tracking-tight">
              Dashboard Overview
            </h3>
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-white/15 bg-[#161616] text-xs font-semibold text-neutral-200 hover:border-[#ff6b1a]/60 transition-colors cursor-pointer"
          >
            <span>This Month</span>
            <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
          </button>
        </div>

        {/* Smooth Line Chart */}
        <div className="w-full overflow-hidden select-none">
          <svg
            viewBox={`0 0 ${svgWidth} 220`}
            className="w-full h-auto"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id="overview-area-gradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#ff6b1a" stopOpacity="0.32" />
                <stop offset="65%" stopColor="#ff6b1a" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#ff6b1a" stopOpacity="0.0" />
              </linearGradient>

              <filter id="point-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="3"
                  floodColor="#ff6b1a"
                  floodOpacity="0.65"
                />
              </filter>
            </defs>

            <line
              x1={startX}
              y1={topY}
              x2={endX}
              y2={topY}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />
            <line
              x1={startX}
              y1={midY}
              x2={endX}
              y2={midY}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />
            <line
              x1={startX}
              y1={baselineY}
              x2={endX}
              y2={baselineY}
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="1"
            />

            <text
              x="38"
              y={topY + 4}
              textAnchor="end"
              className="text-[11px] font-mono fill-neutral-500 select-none"
            >
              100
            </text>
            <text
              x="38"
              y={midY + 4}
              textAnchor="end"
              className="text-[11px] font-mono fill-neutral-500 select-none"
            >
              50
            </text>
            <text
              x="38"
              y={baselineY + 4}
              textAnchor="end"
              className="text-[11px] font-mono fill-neutral-500 select-none"
            >
              0
            </text>

            <path d={areaPath} fill="url(#overview-area-gradient)" />

            <path
              d={smoothCurve}
              fill="none"
              stroke="#ff6b1a"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {points.map((pt, i) => (
              <g key={i}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4.5"
                  fill="#ff6b1a"
                  stroke="#0a0a0a"
                  strokeWidth="2"
                  filter="url(#point-glow)"
                  className="transition-transform duration-200 hover:scale-125 cursor-pointer"
                />
                <text
                  x={pt.x}
                  y="204"
                  textAnchor="middle"
                  className="text-[11.5px] font-mono fill-neutral-400 select-none"
                >
                  {pt.day}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}

export default DashboardOverviewCard;
