'use client';

import React from 'react';
import { AlertCircle, ArrowDown, RotateCcw, CheckCircle2 } from 'lucide-react';
import { TactileInventoryItem, formatCurrency } from '@/lib/tactile-store';
import { InventoryIndexCard } from './InventoryIndexCard';

export interface LowStockSlideProps {
  items: TactileInventoryItem[];
  onSelect: (itemId: string) => void;
  onAdjust: (itemId: string, delta: number, note?: string) => void;
  onUpdate: (
    itemId: string,
    updates: Pick<
      TactileInventoryItem,
      'name' | 'category' | 'stockCount' | 'reorderThreshold' | 'unitPrice' | 'supplier'
    >,
    note?: string
  ) => void;
  onDelete: (itemId: string) => void;
  onRestockAll: () => void;
  onJumpNext: () => void;
}

export function LowStockSlide({
  items,
  onSelect,
  onAdjust,
  onUpdate,
  onDelete,
  onRestockAll,
  onJumpNext,
}: LowStockSlideProps) {
  const watchlist = items
    .filter((item) => item.stockCount <= item.reorderThreshold)
    .sort(
      (a, b) =>
        a.stockCount - a.reorderThreshold - (b.stockCount - b.reorderThreshold)
    );

  const totalDeficit = watchlist.reduce(
    (sum, item) => sum + Math.max(0, item.reorderThreshold - item.stockCount),
    0
  );
  const estimatedRestockSpend = watchlist.reduce((sum, item) => {
    const deficit = Math.max(0, item.reorderThreshold - item.stockCount);
    const targetQty = Math.max(deficit + 10, item.reorderThreshold * 2 - item.stockCount);
    return sum + targetQty * item.unitPrice;
  }, 0);

  return (
    <div className="h-full flex flex-col p-4 sm:p-7 md:p-8 overflow-hidden">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4 pb-3 sm:pb-5 border-b border-[#E2DDD5] shrink-0">
        <div>
          <p className="font-mono tabular-nums text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#78716C]">
            Slide 02 / Reorder Attention
          </p>
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mt-0.5 sm:mt-1">
            <h2 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[34px] sm:text-5xl text-[#1C1917] leading-[1.02] tracking-[-0.02em]">
              Low Stock Watchlist
            </h2>
            {watchlist.length > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 border border-[#C84B31] text-[#C84B31] font-mono tabular-nums text-[11px] sm:text-xs uppercase whitespace-nowrap shrink-0">
                <AlertCircle className="h-3 sm:h-3.5 w-3 sm:w-3.5 shrink-0" />
                {watchlist.length} Flagged
              </span>
            )}
          </div>
          <p className="text-xs text-[#78716C] mt-1.5 sm:mt-2">
            Items where{' '}
            <span className="font-mono tabular-nums text-[#1C1917]">
              stockCount &lt;= reorderThreshold
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 sm:gap-6">
          <div className="flex items-center gap-4 sm:gap-6 border-l-0 sm:border-l border-[#E2DDD5] pl-0 sm:pl-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">Deficit</p>
              <p
                className={`font-mono tabular-nums text-base sm:text-lg font-medium ${
                  totalDeficit > 0 ? 'text-[#C84B31]' : 'text-[#1C1917]'
                }`}
              >
                {totalDeficit} units
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">Est. Reorder</p>
              <p className="font-mono tabular-nums text-base sm:text-lg font-medium text-[#1C1917]">
                {formatCurrency(estimatedRestockSpend)}
              </p>
            </div>
          </div>

          {watchlist.length > 0 && (
            <button
              type="button"
              onClick={onRestockAll}
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restock All</span>
            </button>
          )}
        </div>
      </header>

      {/* Body */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden touch-pan-y overscroll-contain py-5 pr-2 pb-3">
        {watchlist.length === 0 ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center border border-[#E2DDD5] bg-[#F3F0EA] p-10 text-center">
            <CheckCircle2 className="h-8 w-8 text-[#1C1917] stroke-[1.5] mb-3" />
            <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl text-[#1C1917]">
              Every shelf is above threshold
            </h3>
            <p className="text-xs text-[#78716C] mt-2 max-w-md">
              All inventory index cards currently exceed their reorder thresholds. Reduce any card
              count on Slide 01 to watch it appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 pr-2 pb-2">
            {watchlist.map((item) => (
              <InventoryIndexCard
                key={item.id}
                item={item}
                onSelect={onSelect}
                onAdjust={onAdjust}
                onUpdate={onUpdate}
                onDelete={onDelete}
                showRestockButton
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="pt-3 border-t border-[#E2DDD5] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#78716C] shrink-0">
        <span className="font-mono tabular-nums">
          {watchlist.length} item{watchlist.length === 1 ? '' : 's'} requiring replenishment
        </span>
        <button
          type="button"
          onClick={onJumpNext}
          className="inline-flex items-center gap-1.5 text-[#1C1917] hover:opacity-75 cursor-pointer transition-opacity"
        >
          <span>Activity &amp; Restock Log</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </footer>
    </div>
  );
}
