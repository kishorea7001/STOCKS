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
import { Bot } from 'lucide-react';
import { InvoiceWaybillModal } from '@/components/invoice/InvoiceWaybillModal';
import { InventoryAgentDrawer } from '@/components/agent/InventoryAgentDrawer';
import { MobileStockroomView } from '@/components/mobile/MobileStockroomView';
import { AgentProposedAction } from '@/lib/agent-types';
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
  const [isAgentOpen, setIsAgentOpen] = useState(false);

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
        'name' | 'category' | 'stockCount' | 'reorderThreshold' | 'unitPrice' | 'supplier'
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
        sku: target.sku,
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

  const recentCopilotTransactions = useMemo(
    () =>
      activityLog.slice(0, 30).map((e) => ({
        productId: e.itemId,
        productName: e.itemName,
        actionType:
          e.type === 'RESTOCK'
            ? 'RESTOCK'
            : typeof e.delta === 'number' && e.delta < 0
            ? 'SALE'
            : e.type,
        quantityChanged: e.delta ?? 0,
        unit: 'units',
        rawTranscript: e.note,
        createdAt: e.timestamp,
      })),
    [activityLog]
  );

  const agentCatalog = useMemo(
    () =>
      items.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        stockCount: item.stockCount,
        reorderThreshold: item.reorderThreshold,
        unitPrice: item.unitPrice,
        unit: 'units',
        supplier: item.supplier,
      })),
    [items]
  );

  const handleApplyAgentActions = useCallback(
    (actions: AgentProposedAction[]) => {
      if (actions.length === 0) return;

      const now = new Date().toISOString();
      const newLogs: ActivityEntry[] = [];
      let nextItems = [...items];

      for (const act of actions) {
        if (act.type === 'ADJUST_STOCK') {
          const target = nextItems.find((i) => i.id === act.productId);
          if (!target) continue;
          const signedDelta = act.direction === 'SALE' ? -act.quantity : act.quantity;
          const nextCount = Math.max(0, Number((target.stockCount + signedDelta).toFixed(3)));
          const appliedDelta = Number((nextCount - target.stockCount).toFixed(3));
          if (appliedDelta === 0) continue;

          nextItems = nextItems.map((i) =>
            i.id === target.id ? { ...i, stockCount: nextCount, lastUpdated: now } : i
          );
          newLogs.push({
            id: `log-agent-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            itemId: target.id,
            itemName: target.name,
            type: act.direction === 'RESTOCK' ? 'RESTOCK' : 'ADJUST',
            delta: appliedDelta,
            previousCount: target.stockCount,
            nextCount,
            note: `Applied via AI Stock Agent (${appliedDelta > 0 ? `+${appliedDelta}` : appliedDelta}).`,
            timestamp: now,
          });
        } else if (act.type === 'EDIT_ITEM') {
          const target = nextItems.find((i) => i.id === act.productId);
          if (!target) continue;
          const nextStock = act.newStock !== undefined ? act.newStock : target.stockCount;
          const updated: TactileInventoryItem = {
            ...target,
            name: act.newName ?? target.name,
            stockCount: nextStock,
            unitPrice: act.newPrice ?? target.unitPrice,
            reorderThreshold: act.newThreshold ?? target.reorderThreshold,
            category: act.newCategory ?? target.category,
            lastUpdated: now,
          };
          nextItems = nextItems.map((i) => (i.id === target.id ? updated : i));
          newLogs.push({
            id: `log-agent-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            itemId: target.id,
            itemName: updated.name,
            type: 'EDIT',
            previousCount: target.stockCount,
            nextCount: updated.stockCount,
            note: 'Updated item details via AI Stock Agent.',
            timestamp: now,
          });
        } else if (act.type === 'CREATE_ITEM') {
          const created: TactileInventoryItem = {
            id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: act.name,
            category: act.category,
            stockCount: act.stockCount,
            reorderThreshold: act.reorderThreshold ?? 10,
            unitPrice: act.unitPrice,
            supplier: act.supplier ?? 'Direct Vendor',
            lastUpdated: now,
          };
          nextItems = [created, ...nextItems];
          newLogs.push({
            id: `log-agent-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            itemId: created.id,
            itemName: created.name,
            type: 'CREATE',
            delta: created.stockCount,
            previousCount: 0,
            nextCount: created.stockCount,
            note: `Created new card via AI Stock Agent (${created.supplier}).`,
            timestamp: now,
          });
        }
      }

      setItems(nextItems);
      if (newLogs.length > 0) {
        setActivityLog((prev) => [...newLogs, ...prev].slice(0, 200));
      }
    },
    [items]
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
      <>
        <MobileStockroomView
          items={items}
          activityLog={activityLog}
          userLabel={userLabel}
          onAdjust={handleAdjust}
          onUpdate={handleUpdate}
          onCreate={handleCreate}
          onDelete={handleDelete}
          onRestockAll={handleRestockAll}
          onResetSample={handleResetSample}
          onOpenAgent={() => setIsAgentOpen(true)}
          onOpenInvoice={() => setIsInvoiceOpen(true)}
          onSignOut={onSignOut ?? handleDefaultSignOut}
        />

        <div
          ref={scrollContainerRef}
          className="hidden md:block tactile-scope relative h-dvh w-full overflow-y-auto overflow-x-hidden bg-[#F3F0EA] text-[#1C1917] font-[family-name:'Plus_Jakarta_Sans','Inter',sans-serif] select-text scroll-smooth"
        >
          <SlideIndicator
            activeIndex={activeSlideIndex}
            onSelect={jumpToSlide}
            onOpenAgent={() => setIsAgentOpen(true)}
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
                onOpenAgent={() => setIsAgentOpen(true)}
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

          {/* Fixed Warm Paper Quick-Launch Agent Pill (desktop/tablet) */}
          <button
            type="button"
            onClick={() => setIsAgentOpen(true)}
            aria-label="Open AI Stock Assistant"
            style={{ boxShadow: '3px 3px 0px #DFD9CE' }}
            className="hidden md:flex fixed bottom-6 right-6 z-40 px-3.5 py-2 border border-[#1C1917] bg-[#FAF8F5] hover:bg-[#EFECE6] text-[#1C1917] items-center gap-2 text-xs font-medium cursor-pointer transition-colors"
          >
            <Bot className="h-4 w-4 stroke-[1.75]" />
            <span className="font-mono uppercase tracking-[0.06em] text-[11px]">Ask AI</span>
          </button>
        </div>

        <InvoiceWaybillModal
          isOpen={isInvoiceOpen}
          onClose={() => setIsInvoiceOpen(false)}
          catalog={invoiceCatalog}
          recentDispatches={recentDispatches}
          onDeductStock={handleDeductForInvoice}
        />

        <InventoryAgentDrawer
          isOpen={isAgentOpen}
          onClose={() => setIsAgentOpen(false)}
          catalog={agentCatalog}
          recentTransactions={recentCopilotTransactions}
          useServerApi
          onApplyActions={handleApplyAgentActions}
        />
      </>
    </MotionConfig>
  );
}
