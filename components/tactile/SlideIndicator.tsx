'use client';

import React from 'react';
import { Bot } from 'lucide-react';

export interface SlideIndicatorItem {
  id: string;
  code: string;
  label: string;
  count?: number;
  hasWarning?: boolean;
}

export interface SlideIndicatorProps {
  slides: SlideIndicatorItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onOpenAgent?: () => void;
}

/**
 * Fixed slide navigator in matte Warm Paper editorial styling.
 * - Desktop (`sm+`): vertical right-edge folio indicator.
 * - Mobile (`< sm`): compact bottom floating index dock with matte hard-offset edge.
 * Terracotta (#C84B31) is used strictly for the low-stock warning indicator dot.
 */
export function SlideIndicator({
  slides,
  activeIndex,
  onSelect,
  onOpenAgent,
}: SlideIndicatorProps) {
  return (
    <>
      {/* Desktop right-edge vertical slide indicator */}
      <nav
        aria-label="Slide navigation"
        className="fixed right-2.5 md:right-4 top-1/2 -translate-y-1/2 z-50 hidden sm:flex flex-col items-center gap-3 select-none"
      >
        <div className="flex flex-col items-end gap-3 bg-[#FAF8F5] border border-[#E2DDD5] px-2 py-2.5">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => onSelect(idx)}
                aria-label={`Jump to slide ${slide.code}: ${slide.label}`}
                aria-current={isActive ? 'true' : undefined}
                className="group flex items-center gap-2 cursor-pointer focus:outline-none"
              >
                <span
                  className={`text-[10px] tracking-[0.08em] uppercase font-mono tabular-nums transition-colors ${
                    isActive
                      ? 'text-[#1C1917] font-semibold'
                      : 'text-[#78716C] group-hover:text-[#1C1917]'
                  }`}
                >
                  {slide.code}
                </span>

                <span
                  className={`block transition-all ${
                    isActive
                      ? 'w-5 h-[2px] bg-[#1C1917]'
                      : 'w-2.5 h-[1px] bg-[#E2DDD5] group-hover:w-4 group-hover:bg-[#78716C]'
                  }`}
                />

                {slide.hasWarning && (
                  <span
                    className="h-1.5 w-1.5 bg-[#C84B31] shrink-0"
                    title="Low stock items on watchlist"
                  />
                )}
              </button>
            );
          })}
        </div>

        <span className="font-mono tabular-nums text-[10px] text-[#78716C] tracking-[0.12em] uppercase pr-1">
          0{activeIndex + 1} / 0{slides.length}
        </span>
      </nav>

      {/* Mobile bottom floating matte folio dock */}
      <nav
        aria-label="Mobile slide navigation"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        className="fixed bottom-0 left-0 right-0 z-50 flex sm:hidden justify-center px-3 pt-1 pointer-events-none select-none"
      >
        <div
          style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
          className="pointer-events-auto inline-flex items-center gap-1 bg-[#FAF8F5] border border-[#D8D2C8] p-1"
        >
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            const shortLabel =
              idx === 0 ? 'All' : idx === 1 ? 'Low' : 'Log';
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => onSelect(idx)}
                aria-label={`Jump to slide ${slide.code}: ${slide.label}`}
                aria-current={isActive ? 'true' : undefined}
                className={`px-3 py-1.5 font-mono tabular-nums text-[10px] uppercase tracking-[0.08em] flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#1C1917] text-[#FAF8F5]'
                    : 'text-[#78716C] hover:text-[#1C1917]'
                }`}
              >
                <span>{slide.code}</span>
                <span>{shortLabel}</span>
                {slide.hasWarning && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#C84B31] shrink-0"
                    title="Low stock items on watchlist"
                  />
                )}
              </button>
            );
          })}
          {onOpenAgent && (
            <button
              type="button"
              onClick={onOpenAgent}
              aria-label="Open AI Stock Assistant"
              className="ml-0.5 pl-2.5 pr-2.5 py-1.5 border-l border-[#E2DDD5] bg-[#EFECE6] text-[#1C1917] active:bg-[#1C1917] active:text-[#FAF8F5] font-mono text-[10px] uppercase tracking-[0.08em] flex items-center gap-1 cursor-pointer transition-colors touch-manipulation shrink-0"
            >
              <Bot className="h-3.5 w-3.5 stroke-[1.75]" />
              <span>AI</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
}
