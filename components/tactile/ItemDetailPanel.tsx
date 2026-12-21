'use client';

import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, AlertCircle } from 'lucide-react';
import {
  ActivityEntry,
  TactileInventoryItem,
  formatCurrency,
  formatEditorialDate,
} from '@/lib/tactile-store';

export interface ItemDetailPanelProps {
  item: TactileInventoryItem | null;
  history: ActivityEntry[];
  onClose: () => void;
  onQuickRestock: (itemId: string, amount: number, note: string) => void;
}

const RESTOCK_AMOUNTS = [5, 10, 25] as const;

/**
 * Focused Item Detail Drawer/Panel rendered via Framer Motion AnimatePresence
 * over a light matte backdrop (`rgba(28, 25, 23, 0.25)` — zero blur, zero shadow).
 */
export function ItemDetailPanel({
  item,
  history,
  onClose,
  onQuickRestock,
}: ItemDetailPanelProps) {
  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  const isLowStock = item ? item.stockCount <= item.reorderThreshold : false;
  const meterMax = item
    ? Math.max(item.stockCount, item.reorderThreshold * 2, 20)
    : 20;
  const stockPct = item
    ? Math.min(100, Math.max(0, (item.stockCount / meterMax) * 100))
    : 0;
  const thresholdPct = item
    ? Math.min(100, Math.max(0, (item.reorderThreshold / meterMax) * 100))
    : 0;

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-3.5 pb-6 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-detail-title"
        >
          {/* Light matte dimmed backdrop (zero backdrop-blur) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            style={{ backgroundColor: 'rgba(28, 25, 23, 0.25)' }}
            className="fixed inset-0"
          />

          {/* Matte Alabaster Detail Panel (#FAF8F5) with 3D hinge entrance & stacked edge */}
          <motion.div
            initial={{ opacity: 0, y: 36, rotateX: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, rotateX: 12, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 290, damping: 28 }}
            style={{
              transformPerspective: 1400,
              transformOrigin: '50% 100%',
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-2xl max-h-[84dvh] sm:max-h-[88vh] flex flex-col bg-[#FAF8F5] border border-[#1C1917] text-[#1C1917] overflow-hidden shadow-[6px_6px_0px_#DFD9CE] sm:shadow-[8px_8px_0px_#DFD9CE]"
          >
            {/* Header */}
            <header className="flex items-start justify-between gap-3 sm:gap-4 p-4 sm:p-6 pb-4 sm:pb-5 border-b border-[#E2DDD5] shrink-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-block px-2 py-0.5 border border-[#E2DDD5] bg-[#F3F0EA] text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                    {item.category}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] tracking-[0.06em] text-[#78716C]">
                    {item.sku}
                  </span>
                  {isLowStock && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-[#C84B31] text-[#C84B31] text-[10px] font-mono uppercase tracking-[0.06em]">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      Low Stock
                    </span>
                  )}
                </div>
                <h2
                  id="item-detail-title"
                  className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl sm:text-4xl leading-[1.08] tracking-[-0.02em] text-[#1C1917]"
                >
                  {item.name}
                </h2>
                <p className="text-xs text-[#78716C] mt-1">
                  Supplied by <span className="text-[#1C1917]">{item.supplier}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close item details"
                title="Close (Esc)"
                className="h-8 w-8 rounded-full border border-[#E2DDD5] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
              {/* Full Specs Grid */}
              <section aria-label="Item specifications">
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#E2DDD5] divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD5] bg-[#F3F0EA]">
                  <div className="p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                      Stock Count
                    </p>
                    <p
                      className={`font-mono tabular-nums text-xl font-medium mt-1 ${
                        isLowStock ? 'text-[#C84B31]' : 'text-[#1C1917]'
                      }`}
                    >
                      {item.stockCount}
                    </p>
                  </div>
                  <div className="p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                      Reorder Level
                    </p>
                    <p className="font-mono tabular-nums text-xl font-medium text-[#1C1917] mt-1">
                      {item.reorderThreshold}
                    </p>
                  </div>
                  <div className="p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                      Unit Price
                    </p>
                    <p className="font-mono tabular-nums text-lg font-medium text-[#1C1917] mt-1.5">
                      {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <div className="p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                      Stock Value
                    </p>
                    <p className="font-mono tabular-nums text-lg font-medium text-[#1C1917] mt-1.5">
                      {formatCurrency(item.stockCount * item.unitPrice)}
                    </p>
                  </div>
                </div>
                <p className="font-mono tabular-nums text-[10px] text-[#78716C] mt-2">
                  Last updated: {formatEditorialDate(item.lastUpdated)} · ID: {item.id}
                </p>
              </section>

              {/* Horizontal Stock-Level Meter vs. Reorder Threshold */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="uppercase tracking-[0.08em] text-[#78716C]">
                    Stock Level vs. Reorder Threshold
                  </span>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {item.stockCount} / {meterMax} units scale
                  </span>
                </div>

                <div className="relative h-5 w-full bg-[#F3F0EA] border border-[#E2DDD5]">
                  {/* Solid matte level fill (terracotta only when low stock) */}
                  <motion.div
                    initial={false}
                    animate={{ width: `${stockPct}%` }}
                    transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                    className={`h-full ${isLowStock ? 'bg-[#C84B31]' : 'bg-[#1C1917]'}`}
                  />

                  {/* Reorder threshold vertical marker */}
                  <div
                    style={{ left: `${thresholdPct}%` }}
                    aria-hidden="true"
                    className="absolute top-[-4px] bottom-[-4px] w-[2px] bg-[#1C1917]"
                  />
                </div>

                <div className="flex items-center justify-between font-mono tabular-nums text-[10px] text-[#78716C]">
                  <span>0</span>
                  <span>
                    Threshold marker: <strong className="text-[#1C1917]">{item.reorderThreshold}</strong>
                    {isLowStock
                      ? ` (${Math.max(0, item.reorderThreshold - item.stockCount)} short)`
                      : ` (+${item.stockCount - item.reorderThreshold} buffer)`}
                  </span>
                  <span>{meterMax}</span>
                </div>
              </section>

              {/* Quick Restock Controls */}
              <section className="p-4 bg-[#EFECE6] border border-[#E2DDD5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#1C1917]">Quick Restock</p>
                  <p className="text-[11px] text-[#78716C] mt-0.5">
                    Adds units immediately and logs the entry to Slide 03.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {RESTOCK_AMOUNTS.map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() =>
                        onQuickRestock(
                          item.id,
                          amount,
                          `Quick restock (+${amount} units) from item detail panel.`
                        )
                      }
                      className="px-3.5 py-2 border border-[#1C1917] bg-[#FAF8F5] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FAF8F5] font-mono tabular-nums text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{amount}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Item Edit History */}
              <section className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#E2DDD5] pb-2">
                  <h3 className="text-[11px] uppercase tracking-[0.08em] text-[#78716C]">
                    Item Edit History
                  </h3>
                  <span className="font-mono tabular-nums text-[10px] text-[#78716C]">
                    {history.length} entr{history.length === 1 ? 'y' : 'ies'}
                  </span>
                </div>

                {history.length === 0 ? (
                  <p className="text-xs text-[#78716C] py-4 border border-[#E2DDD5] bg-[#F3F0EA] text-center">
                    No recorded edits or restocks for this item yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E2DDD5] border border-[#E2DDD5] bg-[#FAF8F5]">
                    {history.map((entry) => {
                      const deltaStr =
                        entry.delta !== undefined
                          ? `${entry.delta > 0 ? '+' : ''}${entry.delta}`
                          : entry.previousCount !== undefined && entry.nextCount !== undefined
                          ? `${entry.previousCount} → ${entry.nextCount}`
                          : '—';

                      return (
                        <li
                          key={entry.id}
                          className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="inline-block px-1.5 py-0.5 border border-[#E2DDD5] bg-[#F3F0EA] font-mono text-[10px] uppercase tracking-[0.05em] text-[#1C1917]">
                                {entry.type}
                              </span>
                              <span className="font-mono tabular-nums text-[10px] text-[#78716C]">
                                {formatEditorialDate(entry.timestamp)}
                              </span>
                            </div>
                            <p className="text-[#78716C] mt-1">{entry.note}</p>
                          </div>

                          <span className="font-mono tabular-nums text-[11px] font-medium text-[#1C1917] shrink-0">
                            {deltaStr}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>

            {/* Footer */}
            <footer className="px-4 sm:px-6 py-3 border-t border-[#E2DDD5] bg-[#F3F0EA] flex items-center justify-between gap-3 text-[11px] text-[#78716C] shrink-0">
              <span className="truncate">Tap outside or press Esc to close</span>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1 border border-[#E2DDD5] bg-[#FAF8F5] text-[#1C1917] hover:border-[#1C1917] cursor-pointer transition-colors"
              >
                Close
              </button>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
