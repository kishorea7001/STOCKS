'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, RotateCcw, ArrowUp, FileText } from 'lucide-react';
import {
  ActivityEntry,
  ActivityType,
  exportActivityLogCsv,
  formatEditorialDate,
} from '@/lib/tactile-store';

export interface ActivityLogSlideProps {
  entries: ActivityEntry[];
  onResetSample: () => void;
  onJumpTop: () => void;
  onOpenInvoice?: () => void;
}

const FILTER_OPTIONS: Array<'ALL' | ActivityType> = [
  'ALL',
  'RESTOCK',
  'ADJUST',
  'EDIT',
  'CREATE',
  'DELETE',
];

export function ActivityLogSlide({
  entries,
  onResetSample,
  onJumpTop,
  onOpenInvoice,
}: ActivityLogSlideProps) {
  const [filter, setFilter] = useState<'ALL' | ActivityType>('ALL');
  const [confirmReset, setConfirmReset] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return entries;
    return entries.filter((entry) => entry.type === filter);
  }, [entries, filter]);

  const restockCount = entries.filter((e) => e.type === 'RESTOCK').length;
  const adjustCount = entries.filter((e) => e.type === 'ADJUST').length;

  return (
    <div className="h-full flex flex-col p-4 sm:p-7 md:p-8 overflow-hidden">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4 pb-3 sm:pb-5 border-b border-[#E2DDD5] shrink-0">
        <div>
          <p className="font-mono tabular-nums text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#78716C]">
            Slide 03 / Audit Ledger
          </p>
          <h2 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[34px] sm:text-5xl text-[#1C1917] leading-[1.02] tracking-[-0.02em] mt-0.5 sm:mt-1">
            Activity &amp; Restock Log
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {onOpenInvoice && (
            <button
              type="button"
              onClick={onOpenInvoice}
              className="px-3.5 py-2 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Invoice / Waybill</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => exportActivityLogCsv(entries)}
            className="px-3.5 py-2 border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917] hover:border-[#1C1917] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetSample();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-2 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] text-xs font-medium cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 border border-[#E2DDD5] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917] text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 border border-[#E2DDD5] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Sample Data</span>
            </button>
          )}
        </div>
      </header>

      {/* Filter Row & Totals */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 border-b border-[#E2DDD5] shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={`px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.06em] border cursor-pointer transition-colors ${
                  active
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F5]'
                    : 'border-[#E2DDD5] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-5 font-mono tabular-nums text-[11px] text-[#78716C]">
          <span>Total: {entries.length}</span>
          <span>Restocks: {restockCount}</span>
          <span>Adjusts: {adjustCount}</span>
        </div>
      </div>

      {/* Editorial Ledger: Matte Index Cards on mobile, Table on sm+ */}
      <div className="flex-1 min-h-0 overflow-auto py-3 sm:py-4">
        {filtered.length === 0 ? (
          <div className="h-44 flex items-center justify-center border border-[#E2DDD5] bg-[#F3F0EA] text-xs text-[#78716C]">
            No entries recorded for this filter.
          </div>
        ) : (
          <>
            {/* Mobile stacked matte ledger cards */}
            <ul className="sm:hidden space-y-3 pr-1 pb-1">
              {filtered.map((entry) => {
                const deltaStr =
                  entry.delta !== undefined
                    ? `${entry.delta > 0 ? '+' : ''}${entry.delta}`
                    : entry.previousCount !== undefined && entry.nextCount !== undefined
                    ? `${entry.previousCount} → ${entry.nextCount}`
                    : '—';

                return (
                  <li
                    key={entry.id}
                    style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
                    className="p-3.5 bg-[#FAF8F5] border border-[#D8D2C8] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block px-1.5 py-0.5 border border-[#E2DDD5] bg-[#F3F0EA] font-mono text-[10px] uppercase tracking-[0.05em] text-[#1C1917]">
                        {entry.type}
                      </span>
                      <span className="font-mono tabular-nums text-xs font-medium text-[#1C1917]">
                        {deltaStr}
                      </span>
                    </div>
                    <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-xl leading-tight text-[#1C1917]">
                      {entry.itemName}
                    </p>
                    <p className="text-[11px] text-[#78716C]">{entry.note}</p>
                    <div className="pt-1.5 border-t border-[#E2DDD5] flex items-center justify-between gap-2 font-mono tabular-nums text-[10px] text-[#78716C]">
                      <span>{entry.sku}</span>
                      <span>{formatEditorialDate(entry.timestamp)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Desktop editorial table */}
            <table className="hidden sm:table w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#FAF8F5]">
                <tr className="border-b border-[#1C1917] text-[10px] font-mono uppercase tracking-[0.08em] text-[#78716C]">
                  <th className="py-2.5 pr-4 font-normal">Timestamp</th>
                  <th className="py-2.5 pr-4 font-normal">SKU</th>
                  <th className="py-2.5 pr-4 font-normal">Item</th>
                  <th className="py-2.5 pr-4 font-normal">Action</th>
                  <th className="py-2.5 pr-4 font-normal text-right">Change</th>
                  <th className="py-2.5 font-normal">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD5] text-xs">
                {filtered.map((entry) => {
                  const deltaStr =
                    entry.delta !== undefined
                      ? `${entry.delta > 0 ? '+' : ''}${entry.delta}`
                      : entry.previousCount !== undefined && entry.nextCount !== undefined
                      ? `${entry.previousCount} → ${entry.nextCount}`
                      : '—';

                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-[#F3F0EA] transition-colors"
                    >
                      <td className="py-3 pr-4 font-mono tabular-nums text-[11px] text-[#78716C] whitespace-nowrap">
                        {formatEditorialDate(entry.timestamp)}
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-[11px] text-[#1C1917] whitespace-nowrap">
                        {entry.sku}
                      </td>
                      <td className="py-3 pr-4 font-medium text-[#1C1917] whitespace-nowrap">
                        {entry.itemName}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span className="inline-block px-1.5 py-0.5 border border-[#E2DDD5] bg-[#F3F0EA] font-mono text-[10px] uppercase tracking-[0.05em] text-[#1C1917]">
                          {entry.type}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-[11px] text-[#1C1917] text-right whitespace-nowrap">
                        {deltaStr}
                      </td>
                      <td className="py-3 text-[#78716C] max-w-md">{entry.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        )}
      </div>

      {/* Footer */}
      <footer className="pt-3 border-t border-[#E2DDD5] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#78716C] shrink-0">
        <div className="flex items-center gap-4">
          <span>Persisted locally in browser storage</span>
          <Link href="/dashboard" className="underline underline-offset-2 text-[#1C1917] hover:opacity-70">
            Open Dashboard
          </Link>
        </div>
        <button
          type="button"
          onClick={onJumpTop}
          className="inline-flex items-center gap-1.5 text-[#1C1917] hover:opacity-75 cursor-pointer transition-opacity"
        >
          <span>Return to Top</span>
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
      </footer>
    </div>
  );
}
