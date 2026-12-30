'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  X,
  Package,
  Clock,
  User,
  Bot,
  FileText,
  Download,
  RotateCcw,
  LogOut,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import {
  ActivityEntry,
  ActivityType,
  TACTILE_CATEGORIES,
  TactileInventoryItem,
  exportActivityLogCsv,
  formatCurrency,
  formatEditorialDate,
} from '@/lib/tactile-store';
import {
  ProductArtwork,
  StockroomLogoMark,
  getSavedProductPhoto,
} from './ProductArtwork';
import {
  MobileCatalogItem,
  MobileItemDetailSheet,
} from './MobileItemDetailSheet';

export interface MobileStockroomViewProps {
  items: TactileInventoryItem[];
  activityLog: ActivityEntry[];
  userLabel?: string;
  onAdjust: (itemId: string, delta: number, note?: string) => void;
  onUpdate: (
    itemId: string,
    updates: Pick<
      TactileInventoryItem,
      'name' | 'category' | 'stockCount' | 'reorderThreshold' | 'unitPrice' | 'supplier'
    >,
    note?: string
  ) => void;
  onCreate: (item: Omit<TactileInventoryItem, 'id' | 'lastUpdated'>) => void;
  onDelete: (itemId: string) => void;
  onRestockAll: () => void;
  onResetSample: () => void;
  onOpenAgent: () => void;
  onOpenInvoice: () => void;
  onSignOut?: () => void;
}

type MobileTab = 'inventory' | 'activity' | 'profile';

const LOG_FILTERS: Array<'ALL' | ActivityType> = [
  'ALL',
  'RESTOCK',
  'ADJUST',
  'EDIT',
  'CREATE',
  'DELETE',
];

/**
 * Mobile Stockroom experience (`md:hidden`) matching the clean Stockroom mobile UI
 * in strict Warm Paper & Terracotta Craft styling (`#F3F0EA` / `#FAF8F5` / `#1C1917` / `#C84B31`).
 * Exposes 100% of desktop capabilities on mobile:
 * - 2-column Inventory cards + search + category pills + Add Item
 * - Full-screen Item Details (`Change photo`, name/price/threshold edits, `-`/`+` stepper, `Save changes`, delete)
 * - Activity & Low Stock Watchlist (`Restock All`, CSV Export, Invoice / Waybill, Reset Sample Data)
 * - Profile & Copilot (`Ask AI` voice + chat, Valuation summary, Dashboard/Products links, Sign Out)
 */
export function MobileStockroomView({
  items,
  activityLog,
  userLabel,
  onAdjust,
  onUpdate,
  onCreate,
  onDelete,
  onRestockAll,
  onResetSample,
  onOpenAgent,
  onOpenInvoice,
  onSignOut,
}: MobileStockroomViewProps) {
  const [activeTab, setActiveTab] = useState<MobileTab>('inventory');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'stock-asc' | 'value-desc'>('name');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  // Activity sub-view toggle ('log' vs 'watchlist')
  const [activitySubTab, setActivitySubTab] = useState<'watchlist' | 'log'>('watchlist');
  const [logFilter, setLogFilter] = useState<'ALL' | ActivityType>('ALL');
  const [confirmReset, setConfirmReset] = useState(false);

  // Add item sheet state
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<string>('Grains');
  const [newStock, setNewStock] = useState('25');
  const [newThreshold, setNewThreshold] = useState('12');
  const [newPrice, setNewPrice] = useState('60');
  const [newSupplier, setNewSupplier] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const categories = useMemo(() => {
    const unique = new Set<string>(items.map((i) => i.category));
    return ['All', ...Array.from(unique).sort()];
  }, [items]);

  const lowStockItems = useMemo(
    () =>
      items
        .filter((i) => i.stockCount <= i.reorderThreshold)
        .sort((a, b) => a.stockCount - a.reorderThreshold - (b.stockCount - b.reorderThreshold)),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' ||
        (selectedCategory === '__LOW__'
          ? item.stockCount <= item.reorderThreshold
          : item.category === selectedCategory);
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    return list.sort((a, b) => {
      if (sortBy === 'stock-asc') return a.stockCount - b.stockCount;
      if (sortBy === 'value-desc') return b.stockCount * b.unitPrice - a.stockCount * a.unitPrice;
      return a.name.localeCompare(b.name);
    });
  }, [items, search, selectedCategory, sortBy]);

  const filteredLogs = useMemo(() => {
    if (logFilter === 'ALL') return activityLog;
    return activityLog.filter((entry) => entry.type === logFilter);
  }, [activityLog, logFilter]);

  const totalUnits = items.reduce((s, i) => s + i.stockCount, 0);
  const totalValue = items.reduce((s, i) => s + i.stockCount * i.unitPrice, 0);

  const selectedItem = selectedItemId
    ? items.find((i) => i.id === selectedItemId) ?? null
    : null;

  const selectedDetailItem: MobileCatalogItem | null = selectedItem
    ? {
        id: selectedItem.id,
        name: selectedItem.name,
        category: selectedItem.category,
        stockCount: selectedItem.stockCount,
        reorderThreshold: selectedItem.reorderThreshold,
        unitPrice: selectedItem.unitPrice,
        unit: 'units',
        supplier: selectedItem.supplier,
        lastUpdated: selectedItem.lastUpdated,
      }
    : null;

  const selectedItemHistory = selectedItem
    ? activityLog
        .filter((e) => e.itemId === selectedItem.id)
        .map((e) => ({
          id: e.id,
          label: e.note || e.itemName,
          delta: e.delta,
          timestamp: e.timestamp,
        }))
    : [];

  const handleSaveFromDetail = (
    itemId: string,
    updates: {
      name: string;
      category: string;
      stockCount: number;
      reorderThreshold: number;
      unitPrice: number;
      supplier: string;
    }
  ) => {
    onUpdate(
      itemId,
      {
        name: updates.name,
        category: updates.category,
        stockCount: updates.stockCount,
        reorderThreshold: updates.reorderThreshold,
        unitPrice: updates.unitPrice,
        supplier: updates.supplier,
      },
      `Updated "${updates.name}" via Item Details`
    );
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedSupplier = newSupplier.trim() || 'Direct Vendor';
    const parsedStock = Number(newStock);
    const parsedThreshold = Number(newThreshold);
    const parsedPrice = Number(newPrice);

    if (!trimmedName) {
      setAddError('Item name is required.');
      return;
    }
    if (items.some((i) => i.name.toLowerCase() === trimmedName.toLowerCase())) {
      setAddError('An item with this name already exists.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setAddError('Stock count must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(parsedThreshold) || parsedThreshold < 0) {
      setAddError('Reorder threshold must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setAddError('Unit price must be 0 or greater.');
      return;
    }

    onCreate({
      name: trimmedName,
      category: newCategory,
      stockCount: Math.round(parsedStock),
      reorderThreshold: Math.round(parsedThreshold),
      unitPrice: Number(parsedPrice.toFixed(2)),
      supplier: trimmedSupplier,
    });

    setNewName('');
    setNewStock('25');
    setNewThreshold('12');
    setNewPrice('60');
    setNewSupplier('');
    setAddError(null);
    setIsAdding(false);
  };

  return (
    <div className="md:hidden h-dvh w-full flex flex-col bg-[#F3F0EA] text-[#1C1917] font-[family-name:'Plus_Jakarta_Sans','Inter',sans-serif] overflow-hidden">
      {/* Main Scrollable Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-24">
        {activeTab === 'inventory' && (
          <div className="space-y-3.5">
            {/* Screen 2 Header: "Inventory" + Ask AI + circular "+" button */}
            <header className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[34px] leading-none tracking-[-0.02em] text-[#1C1917]">
                  Inventory
                </h1>
                <p className="font-mono tabular-nums text-[10px] text-[#78716C] mt-1">
                  {items.length} items · {totalUnits} units · {formatCurrency(totalValue)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenAgent}
                  aria-label="Open AI Stock Assistant"
                  className="h-10 px-3 rounded-full border border-[#E2DDD5] bg-[#FAF8F5] text-[#1C1917] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Bot className="h-3.5 w-3.5 text-[#C84B31]" />
                  <span>Ask AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddError(null);
                    setIsAdding(true);
                  }}
                  aria-label="Add new inventory item"
                  className="h-10 w-10 rounded-full bg-[#C84B31] text-[#FAF8F5] flex items-center justify-center active:scale-[0.96] cursor-pointer transition-transform"
                >
                  <Plus className="h-5 w-5 stroke-[2.2]" />
                </button>
              </div>
            </header>

            {/* Rounded Search Box */}
            <div className="relative">
              <Search className="h-4 w-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search items"
                aria-label="Search inventory items"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5] text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1C1917]"
              />
            </div>

            {/* Category Pills Row + Sort */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border cursor-pointer transition-colors shrink-0 ${
                      isActive
                        ? 'bg-[#C84B31] border-[#C84B31] text-[#FAF8F5]'
                        : 'bg-[#FAF8F5] border-[#E2DDD5] text-[#1C1917]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}

              {lowStockItems.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedCategory((prev) => (prev === '__LOW__' ? 'All' : '__LOW__'))
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border cursor-pointer transition-colors shrink-0 ${
                    selectedCategory === '__LOW__'
                      ? 'bg-[#C84B31] border-[#C84B31] text-[#FAF8F5]'
                      : 'bg-[#EFECE6] border-[#C84B31] text-[#C84B31]'
                  }`}
                >
                  Low ({lowStockItems.length})
                </button>
              )}

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'name' | 'stock-asc' | 'value-desc')}
                aria-label="Sort items"
                className="px-3 py-1.5 rounded-full text-xs bg-[#FAF8F5] border border-[#E2DDD5] text-[#78716C] focus:outline-none shrink-0"
              >
                <option value="name">A–Z</option>
                <option value="stock-asc">Lowest Stock</option>
                <option value="value-desc">Highest Value</option>
              </select>
            </div>

            {/* 2-Column Product Cards Grid (matches center screen in Stockroom reference) */}
            {filteredItems.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5] text-center space-y-2">
                <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917]">
                  No matching items
                </p>
                <p className="text-xs text-[#78716C]">
                  Try another search term or tap + to add a new product.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filteredItems.map((item) => {
                  const isOut = item.stockCount <= 0;
                  const isLow = item.stockCount <= item.reorderThreshold;
                  const photoUrl = getSavedProductPhoto(item.id, item.name);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItemId(item.id)}
                      className="text-left bg-[#FAF8F5] border border-[#E2DDD5] rounded-2xl p-2.5 flex flex-col justify-between active:scale-[0.98] cursor-pointer transition-transform"
                    >
                      <div className="w-full aspect-[4/3] rounded-xl bg-[#F3F0EA] border border-[#E2DDD5] overflow-hidden flex items-center justify-center mb-2.5">
                        <ProductArtwork
                          name={item.name}
                          category={item.category}
                          customPhotoUrl={photoUrl}
                          className="w-16 h-16"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[13px] font-semibold leading-snug text-[#1C1917] line-clamp-2 min-h-[2.2rem]">
                          {item.name}
                        </p>

                        <div className="flex items-center justify-between gap-1 pt-0.5">
                          <span className="font-mono tabular-nums text-[11px] font-medium text-[#78716C] truncate">
                            {item.stockCount} pcs
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium whitespace-nowrap shrink-0 ${
                              isOut || isLow
                                ? 'bg-[#EFECE6] text-[#C84B31] border border-[#C84B31]/40'
                                : 'bg-[#F3F0EA] text-[#1C1917] border border-[#E2DDD5]'
                            }`}
                          >
                            {isOut ? 'Out' : isLow ? 'Low stock' : 'In stock'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="space-y-4">
            <header className="flex items-center justify-between gap-2">
              <div>
                <h1 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[34px] leading-none tracking-[-0.02em] text-[#1C1917]">
                  Activity
                </h1>
                <p className="font-mono tabular-nums text-[10px] text-[#78716C] mt-1">
                  {lowStockItems.length} low stock · {activityLog.length} entries
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenInvoice}
                className="px-3 py-2 rounded-full border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Invoice</span>
              </button>
            </header>

            {/* Sub-tab Switch: Watchlist vs Log */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5]">
              <button
                type="button"
                onClick={() => setActivitySubTab('watchlist')}
                className={`py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                  activitySubTab === 'watchlist'
                    ? 'bg-[#C84B31] text-[#FAF8F5]'
                    : 'text-[#78716C]'
                }`}
              >
                Low Watchlist ({lowStockItems.length})
              </button>
              <button
                type="button"
                onClick={() => setActivitySubTab('log')}
                className={`py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                  activitySubTab === 'log'
                    ? 'bg-[#1C1917] text-[#FAF8F5]'
                    : 'text-[#78716C]'
                }`}
              >
                Restock Log ({activityLog.length})
              </button>
            </div>

            {activitySubTab === 'watchlist' ? (
              <div className="space-y-3">
                {lowStockItems.length > 0 && (
                  <button
                    type="button"
                    onClick={onRestockAll}
                    className="w-full py-2.5 rounded-xl bg-[#1C1917] text-[#FAF8F5] text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restock All Low Items</span>
                  </button>
                )}

                {lowStockItems.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5] text-center space-y-2">
                    <CheckCircle2 className="h-7 w-7 text-[#1C1917] mx-auto" />
                    <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917]">
                      All shelves stocked
                    </p>
                    <p className="text-xs text-[#78716C]">
                      Every item is currently above its reorder minimum.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {lowStockItems.map((item) => (
                      <li
                        key={item.id}
                        className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5] flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedItemId(item.id)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <p className="text-sm font-semibold text-[#1C1917] truncate">
                            {item.name}
                          </p>
                          <p className="font-mono tabular-nums text-[11px] text-[#C84B31] mt-0.5">
                            {item.stockCount} left (min {item.reorderThreshold})
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onAdjust(
                              item.id,
                              10,
                              `Quick mobile restock (+10) for ${item.name}.`
                            )
                          }
                          className="px-3 py-1.5 rounded-xl bg-[#C84B31] text-[#FAF8F5] text-xs font-mono font-medium shrink-0 cursor-pointer"
                        >
                          +10
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {LOG_FILTERS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLogFilter(f)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase border cursor-pointer shrink-0 ${
                        logFilter === f
                          ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF8F5]'
                          : 'bg-[#FAF8F5] border-[#E2DDD5] text-[#78716C]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportActivityLogCsv(activityLog)}
                    className="flex-1 py-2 rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                  {confirmReset ? (
                    <button
                      type="button"
                      onClick={() => {
                        onResetSample();
                        setConfirmReset(false);
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#C84B31] text-[#FAF8F5] text-xs font-medium cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="flex-1 py-2 rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] text-[#78716C] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset Data
                    </button>
                  )}
                </div>

                <ul className="space-y-2">
                  {filteredLogs.slice(0, 40).map((entry) => (
                    <li
                      key={entry.id}
                      className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1C1917] truncate">
                          {entry.itemName}
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#F3F0EA] border border-[#E2DDD5] text-[#78716C] uppercase shrink-0">
                          {entry.type}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#78716C]">{entry.note}</p>
                      <div className="flex items-center justify-between font-mono tabular-nums text-[10px] text-[#78716C]">
                        <span>{formatEditorialDate(entry.timestamp)}</span>
                        {entry.delta !== undefined && entry.delta !== 0 && (
                          <span className={entry.delta < 0 ? 'text-[#C84B31]' : 'text-[#1C1917]'}>
                            {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-4">
            <header className="flex items-center gap-2.5">
              <StockroomLogoMark className="h-7 w-7" />
              <div>
                <h1 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[30px] leading-none text-[#1C1917]">
                  Stockroom Profile
                </h1>
                <p className="text-xs text-[#78716C] mt-0.5">
                  {userLabel || 'Shopkeeper Workspace'}
                </p>
              </div>
            </header>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5]">
                <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                  Total Value
                </p>
                <p className="font-mono tabular-nums text-lg font-semibold text-[#1C1917] mt-1">
                  {formatCurrency(totalValue)}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5]">
                <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                  Low Alerts
                </p>
                <p
                  className={`font-mono tabular-nums text-lg font-semibold mt-1 ${
                    lowStockItems.length > 0 ? 'text-[#C84B31]' : 'text-[#1C1917]'
                  }`}
                >
                  {lowStockItems.length}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5] divide-y divide-[#E2DDD5]">
              <button
                type="button"
                onClick={onOpenAgent}
                className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Bot className="h-4 w-4 text-[#C84B31]" />
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">
                      AI Stock Copilot (Voice &amp; Chat)
                    </p>
                    <p className="text-[11px] text-[#78716C]">
                      Speak or type in English, Hindi, Hinglish, Telugu
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#78716C]" />
              </button>

              <button
                type="button"
                onClick={onOpenInvoice}
                className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-[#1C1917]" />
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">
                      Invoice &amp; Export Waybill
                    </p>
                    <p className="text-[11px] text-[#78716C]">
                      Create GST invoice or dispatch waybill
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#78716C]" />
              </button>

              <Link
                href="/products"
                className="w-full px-4 py-3.5 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <Package className="h-4 w-4 text-[#1C1917]" />
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">
                      PostgreSQL Products Catalog
                    </p>
                    <p className="text-[11px] text-[#78716C]">
                      Switch to synced database inventory view
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#78716C]" />
              </Link>

              <Link
                href="/dashboard"
                className="w-full px-4 py-3.5 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-4 w-4 text-[#1C1917]" />
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">
                      Store Overview &amp; Alerts
                    </p>
                    <p className="text-[11px] text-[#78716C]">
                      Open full dashboard analytics and settings
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#78716C]" />
              </Link>
            </div>

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full py-3 rounded-xl border border-[#C84B31] bg-[#FAF8F5] text-[#C84B31] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Floating Navigation Dock (Inventory | Activity | Profile — matches Stockroom center screen) */}
      <nav
        aria-label="Mobile app navigation"
        style={{ paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))' }}
        className="fixed bottom-0 left-0 right-0 z-50 px-3 pt-1 bg-[#F3F0EA]/95 border-t border-[#E2DDD5]"
      >
        <div className="max-w-md mx-auto grid grid-cols-3 gap-1 bg-[#FAF8F5] border border-[#E2DDD5] rounded-2xl p-1">
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              activeTab === 'inventory'
                ? 'bg-[#EFECE6] text-[#C84B31]'
                : 'text-[#78716C]'
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Inventory</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`relative py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              activeTab === 'activity'
                ? 'bg-[#EFECE6] text-[#C84B31]'
                : 'text-[#78716C]'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>Activity</span>
            {lowStockItems.length > 0 && (
              <span className="absolute top-1.5 right-6 h-2 w-2 rounded-full bg-[#C84B31]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              activeTab === 'profile'
                ? 'bg-[#EFECE6] text-[#C84B31]'
                : 'text-[#78716C]'
            }`}
          >
            <User className="h-4 w-4" />
            <span>Profile</span>
          </button>
        </div>
      </nav>

      {/* Mobile Add Item Sheet */}
      {isAdding && (
        <div
          className="fixed inset-0 z-[75] flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Add new product"
        >
          <div
            style={{ backgroundColor: 'rgba(28, 25, 23, 0.25)' }}
            className="fixed inset-0"
            onClick={() => setIsAdding(false)}
          />
          <form
            onSubmit={handleCreateSubmit}
            className="relative z-10 w-full max-h-[88dvh] overflow-y-auto bg-[#FAF8F5] border-t border-[#1C1917] rounded-t-2xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E2DDD5]">
              <h2 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917]">
                Add Inventory Item
              </h2>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                aria-label="Close add form"
                className="h-8 w-8 rounded-full border border-[#E2DDD5] bg-[#F3F0EA] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {addError && (
              <p className="text-xs font-mono text-[#C84B31]">{addError}</p>
            )}

            <label className="block">
              <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                Item Name
              </span>
              <input
                type="text"
                required
                placeholder="e.g. 14 inch Esuru Roll"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl bg-[#F3F0EA] border border-[#E2DDD5] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                  Category
                </span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2.5 rounded-xl bg-[#F3F0EA] border border-[#E2DDD5] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                >
                  {TACTILE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                  Supplier
                </span>
                <input
                  type="text"
                  placeholder="Direct Vendor"
                  value={newSupplier}
                  onChange={(e) => setNewSupplier(e.target.value)}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl bg-[#F3F0EA] border border-[#E2DDD5] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="block">
                <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                  Stock
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[#F3F0EA] border border-[#E2DDD5] text-sm font-mono tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                  Min Level
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[#F3F0EA] border border-[#E2DDD5] text-sm font-mono tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                  Price (₹)
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[#F3F0EA] border border-[#E2DDD5] text-sm font-mono tabular-nums"
                />
              </label>
            </div>

            <div
              style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
              className="flex items-center gap-2.5 pt-2"
            >
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="flex-1 py-3 rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] text-sm font-medium text-[#1C1917] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-[#C84B31] text-[#FAF8F5] text-sm font-semibold cursor-pointer"
              >
                Save item
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mobile Full-Screen Item Details View */}
      <MobileItemDetailSheet
        item={selectedDetailItem}
        categories={categories}
        history={selectedItemHistory}
        onClose={() => setSelectedItemId(null)}
        onSaveItem={handleSaveFromDetail}
        onDeleteItem={onDelete}
      />
    </div>
  );
}
