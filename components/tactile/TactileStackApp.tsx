'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MotionConfig } from 'framer-motion';
import {
  ActivityEntry,
  INITIAL_TACTILE_ITEMS,
  INITIAL_TACTILE_LOG,
  TactileInventoryItem,
  loadTactileItems,
  loadTactileLog,
  saveTactileItems,
  saveTactileLog,
} from '@/lib/tactile-store';
import { logoutUser } from '@/lib/inventory-client';
import { StackSlide } from './StackSlide';
import { SlideIndicator } from './SlideIndicator';
import { AllInventorySlide } from './AllInventorySlide';
import { LowStockSlide } from './LowStockSlide';
import { ActivityLogSlide } from './ActivityLogSlide';
import { ItemDetailPanel } from './ItemDetailPanel';
import { InvoiceWaybillModal } from '@/components/invoice/InvoiceWaybillModal';
import { InvoiceDocumentType, InvoiceLineItem } from '@/lib/invoice-waybill';

const SLIDE_IDS = ['slide-all', 'slide-low-stock', 'slide-activity'] as const;
const MOCK_AUTH_KEY = 'tactile-mock-auth-v1';

export interface TactileStackAppProps {
  onSignOut?: () => void;
  userLabel?: string;
}

export function TactileStackApp({ onSignOut, userLabel }: TactileStackAppProps = {}) {
  const router = useRouter();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [items, setItems] = useState<TactileInventoryItem[]>(INITIAL_TACTILE_ITEMS);
  const [activityLog, setActivityLog] = useState<ActivityEntry[]>(INITIAL_TACTILE_LOG);
  const [hydrated, setHydrated] = useState(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  // Hydrate from localStorage strictly on client to avoid SSR mismatch
  useEffect(() => {
    const storedItems = loadTactileItems();
    const storedLog = loadTactileLog();
    queueMicrotask(() => {
      setItems(storedItems);
      setActivityLog(storedLog);
      setHydrated(true);
    });
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    saveTactileItems(items);
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveTactileLog(activityLog);
  }, [activityLog, hydrated]);

  // Track active slide index for right-edge indicator
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const containerTop = container.getBoundingClientRect().top;
      let closestIdx = 0;
      let minDist = Number.POSITIVE_INFINITY;

      SLIDE_IDS.forEach((id, idx) => {
        const el = document.getElementById(id);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(rect.top - containerTop);
        if (rect.top <= containerTop + container.clientHeight * 0.45 && dist < minDist) {
          minDist = dist;
          closestIdx = idx;
        }
      });

      setActiveSlideIndex(closestIdx);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  const jumpToSlide = useCallback((index: number) => {
    const container = scrollContainerRef.current;
    const targetId = SLIDE_IDS[index];
    const targetEl = targetId ? document.getElementById(targetId) : null;
    if (!container || !targetEl) return;

    container.scrollTo({
      top: targetEl.offsetTop,
      behavior: 'smooth',
    });
  }, []);

  const appendLog = useCallback((entry: Omit<ActivityEntry, 'id' | 'timestamp'>) => {
    const newEntry: ActivityEntry = {
      ...entry,
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setActivityLog((prev) => [newEntry, ...prev.slice(0, 199)]);
  }, []);

  const handleAdjust = useCallback(
    (itemId: string, delta: number, customNote?: string) => {
      const target = items.find((item) => item.id === itemId);
      if (!target) return;

      const nextCount = Math.max(0, target.stockCount + delta);
      const appliedDelta = nextCount - target.stockCount;
      if (appliedDelta === 0) return;

      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, stockCount: nextCount, lastUpdated: now } : item
        )
      );
      appendLog({
        itemId: target.id,
        itemName: target.name,
        sku: target.sku,
        type:
          appliedDelta > 1 || customNote?.toLowerCase().includes('restock')
            ? 'RESTOCK'
            : 'ADJUST',
        delta: appliedDelta,
        previousCount: target.stockCount,
        nextCount,
        note:
          customNote ||
          (appliedDelta > 0
            ? `Manual increment of +${appliedDelta} unit${appliedDelta === 1 ? '' : 's'}.`
            : `Manual deduction of ${appliedDelta} unit${appliedDelta === -1 ? '' : 's'}.`),
      });
    },
    [items, appendLog]
  );

  const handleUpdate = useCallback(
    (
      itemId: string,
      updates: Pick<
        TactileInventoryItem,
        'name' | 'sku' | 'category' | 'stockCount' | 'reorderThreshold' | 'unitPrice' | 'supplier'
      >,
      note?: string
    ) => {
      const target = items.find((item) => item.id === itemId);
      if (!target) return;

      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, ...updates, lastUpdated: now } : item
        )
      );
      appendLog({
        itemId: target.id,
        itemName: updates.name,
        sku: updates.sku,
        type: 'EDIT',
        delta: updates.stockCount - target.stockCount || undefined,
        previousCount: target.stockCount,
        nextCount: updates.stockCount,
        note: note || 'Updated item card details on parchment back-face.',
      });
    },
    [items, appendLog]
  );

  const handleCreate = useCallback(
    (newItem: Omit<TactileInventoryItem, 'id' | 'lastUpdated'>) => {
      const now = new Date().toISOString();
      const created: TactileInventoryItem = {
        ...newItem,
        id: `inv-${Date.now()}`,
        lastUpdated: now,
      };
      setItems((prev) => [created, ...prev]);
      appendLog({
        itemId: created.id,
        itemName: created.name,
        sku: created.sku,
        type: 'CREATE',
        delta: created.stockCount,
        previousCount: 0,
        nextCount: created.stockCount,
        note: `Created new index card supplied by ${created.supplier}.`,
      });
    },
    [appendLog]
  );

  const handleDelete = useCallback(
    (itemId: string) => {
      const target = items.find((i) => i.id === itemId);
      if (!target) return;

      setItems((prev) => prev.filter((i) => i.id !== itemId));
      setSelectedItemId((prev) => (prev === itemId ? null : prev));
      appendLog({
        itemId: target.id,
        itemName: target.name,
        sku: target.sku,
        type: 'DELETE',
        previousCount: target.stockCount,
        nextCount: 0,
        note: 'Removed index card from active catalog.',
      });
    },
    [items, appendLog]
  );

  const handleRestockAll = useCallback(() => {
    const lowItems = items.filter((item) => item.stockCount <= item.reorderThreshold);
    if (lowItems.length === 0) return;

    const now = new Date().toISOString();
    const newEntries: ActivityEntry[] = [];
    const restockMap = new Map<string, number>();

    for (const item of lowItems) {
      const deficit = Math.max(0, item.reorderThreshold - item.stockCount);
      const added = Math.max(deficit + 10, item.reorderThreshold * 2 - item.stockCount);
      const nextCount = item.stockCount + added;
      restockMap.set(item.id, nextCount);
      newEntries.push({
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemId: item.id,
        itemName: item.name,
        sku: item.sku,
        type: 'RESTOCK',
        delta: added,
        previousCount: item.stockCount,
        nextCount,
        note: `Bulk watchlist replenishment (+${added} units).`,
        timestamp: now,
      });
    }

    setItems((prev) =>
      prev.map((item) => {
        const next = restockMap.get(item.id);
        return next !== undefined ? { ...item, stockCount: next, lastUpdated: now } : item;
      })
    );
    setActivityLog((prev) => [...newEntries, ...prev].slice(0, 200));
  }, [items]);

  const handleResetSample = useCallback(() => {
    setItems(INITIAL_TACTILE_ITEMS);
    setActivityLog([
      {
        id: `log-reset-${Date.now()}`,
        itemId: 'system',
        itemName: 'Sample Dataset',
        sku: 'SYSTEM',
        type: 'RESET',
        note: 'Restored initial 8 editorial inventory index cards.',
        timestamp: new Date().toISOString(),
      },
      ...INITIAL_TACTILE_LOG,
    ]);
  }, []);

  const handleDefaultSignOut = useCallback(async () => {
    try {
      window.localStorage.removeItem(MOCK_AUTH_KEY);
    } catch {
      // ignore storage errors
    }
    try {
      await logoutUser();
    } catch {
      // ignore logout network errors
    }
    router.replace('/login');
    router.refresh();
  }, [router]);

  const handleDeductForInvoice = useCallback(
    (lines: InvoiceLineItem[], docNumber: string, docType: InvoiceDocumentType) => {
      const now = new Date().toISOString();
      const qtyByItemId = new Map<string, number>();

      for (const line of lines) {
        if (!line.productId || !Number.isFinite(line.qty) || line.qty <= 0) continue;
        qtyByItemId.set(
          line.productId,
          Number(((qtyByItemId.get(line.productId) ?? 0) + line.qty).toFixed(3))
        );
      }

      if (qtyByItemId.size === 0) return;

      const newEntries: ActivityEntry[] = [];
      for (const item of items) {
        const requestedQty = qtyByItemId.get(item.id);
        if (!requestedQty) continue;
        const nextCount = Math.max(0, Number((item.stockCount - requestedQty).toFixed(3)));
        const appliedDelta = Number((nextCount - item.stockCount).toFixed(3));
        if (appliedDelta === 0) continue;
        newEntries.push({
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          itemId: item.id,
          itemName: item.name,
          sku: item.sku,
          type: 'ADJUST',
          delta: appliedDelta,
          previousCount: item.stockCount,
          nextCount,
          note: `Issued ${docType === 'WAYBILL' ? 'Waybill' : 'Invoice'} ${docNumber}.`,
          timestamp: now,
        });
      }

      setItems((prev) =>
        prev.map((item) => {
          const requestedQty = qtyByItemId.get(item.id);
          if (!requestedQty) return item;
          return {
            ...item,
            stockCount: Math.max(0, Number((item.stockCount - requestedQty).toFixed(3))),
            lastUpdated: now,
          };
        })
      );

      if (newEntries.length > 0) {
        setActivityLog((prev) => [...newEntries, ...prev].slice(0, 200));
      }
    },
    [items]
  );

  const invoiceCatalog = useMemo(
    () =>
      items.map((item) => ({
        id: item.id,
        sku: item.sku,
        name: item.name,
        category: item.category,
        unit: 'units',
        availableStock: item.stockCount,
        unitPrice: item.unitPrice,
      })),
    [items]
  );

  const recentDispatches = useMemo(
    () =>
      activityLog
        .filter((e) => typeof e.delta === 'number' && e.delta < 0)
        .map((e) => ({
          productId: e.itemId,
          sku: e.sku,
          name: e.itemName,
          qty: Math.abs(e.delta ?? 0),
          timestamp: e.timestamp,
        })),
    [activityLog]
  );

  const lowStockCount = items.filter((item) => item.stockCount <= item.reorderThreshold).length;
  const selectedItem = selectedItemId
    ? items.find((item) => item.id === selectedItemId) ?? null
    : null;
  const selectedItemHistory = selectedItem
    ? activityLog.filter((entry) => entry.itemId === selectedItem.id)
    : [];

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={scrollContainerRef}
        className="tactile-scope relative h-dvh w-full overflow-y-auto overflow-x-hidden bg-[#F3F0EA] text-[#1C1917] font-[family-name:'Plus_Jakarta_Sans','Inter',sans-serif] select-text scroll-smooth"
      >
        <SlideIndicator
          activeIndex={activeSlideIndex}
          onSelect={jumpToSlide}
          slides={[
            { id: SLIDE_IDS[0], code: '01', label: 'All Inventory', count: items.length },
            {
              id: SLIDE_IDS[1],
              code: '02',
              label: 'Low Stock Watchlist',
              count: lowStockCount,
              hasWarning: lowStockCount > 0,
            },
            { id: SLIDE_IDS[2], code: '03', label: 'Activity Log', count: activityLog.length },
          ]}
        />

        <main className="relative w-full">
          <StackSlide
            id={SLIDE_IDS[0]}
            index={0}
            scrollContainerRef={scrollContainerRef}
          >
            <AllInventorySlide
              items={items}
              onSelect={setSelectedItemId}
              onAdjust={handleAdjust}
              onUpdate={handleUpdate}
              onCreate={handleCreate}
              onDelete={handleDelete}
              onJumpNext={() => jumpToSlide(1)}
              onSignOut={onSignOut ?? handleDefaultSignOut}
              userLabel={userLabel}
            />
          </StackSlide>

          <StackSlide
            id={SLIDE_IDS[1]}
            index={1}
            scrollContainerRef={scrollContainerRef}
          >
            <LowStockSlide
              items={items}
              onSelect={setSelectedItemId}
              onAdjust={handleAdjust}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
              onRestockAll={handleRestockAll}
              onJumpNext={() => jumpToSlide(2)}
            />
          </StackSlide>

          <StackSlide
            id={SLIDE_IDS[2]}
            index={2}
            isLast
            scrollContainerRef={scrollContainerRef}
          >
            <ActivityLogSlide
              entries={activityLog}
              onResetSample={handleResetSample}
              onJumpTop={() => jumpToSlide(0)}
              onOpenInvoice={() => setIsInvoiceOpen(true)}
            />
          </StackSlide>
        </main>

        <ItemDetailPanel
          item={selectedItem}
          history={selectedItemHistory}
          onClose={() => setSelectedItemId(null)}
          onQuickRestock={handleAdjust}
        />

        <InvoiceWaybillModal
          isOpen={isInvoiceOpen}
          onClose={() => setIsInvoiceOpen(false)}
          catalog={invoiceCatalog}
          recentDispatches={recentDispatches}
          onDeductStock={handleDeductForInvoice}
        />
      </div>
    </MotionConfig>
  );
}
