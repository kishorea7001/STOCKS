'use client';

import React, { useMemo, useState } from 'react';
import { Search, Plus, X, ArrowDown, LayoutGrid, Layers, LogOut } from 'lucide-react';
import {
  TactileInventoryItem,
  TACTILE_CATEGORIES,
  formatCurrency,
} from '@/lib/tactile-store';
import { InventoryIndexCard } from './InventoryIndexCard';
import { FanDeckView } from './FanDeckView';

export interface AllInventorySlideProps {
  items: TactileInventoryItem[];
  onSelect: (itemId: string) => void;
  onAdjust: (itemId: string, delta: number, note?: string) => void;
  onUpdate: (
    itemId: string,
    updates: Pick<
      TactileInventoryItem,
      'name' | 'sku' | 'category' | 'stockCount' | 'reorderThreshold' | 'unitPrice' | 'supplier'
    >,
    note?: string
  ) => void;
  onCreate: (
    item: Omit<TactileInventoryItem, 'id' | 'lastUpdated'>
  ) => void;
  onDelete: (itemId: string) => void;
  onJumpNext: () => void;
  onSignOut?: () => void;
  userLabel?: string;
}

export function AllInventorySlide({
  items,
  onSelect,
  onAdjust,
  onUpdate,
  onCreate,
  onDelete,
  onJumpNext,
  onSignOut,
  userLabel,
}: AllInventorySlideProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'stock-asc' | 'value-desc'>('name');
  const [viewMode, setViewMode] = useState<'deck' | 'grid'>('deck');
  const [isAdding, setIsAdding] = useState(false);

  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newCategory, setNewCategory] = useState<string>('Grains');
  const [newStock, setNewStock] = useState('25');
  const [newThreshold, setNewThreshold] = useState('12');
  const [newPrice, setNewPrice] = useState('60');
  const [newSupplier, setNewSupplier] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const categories = useMemo(() => {
    const unique = new Set<string>(items.map((item) => item.category));
    return ['All', ...Array.from(unique).sort()];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    return list.sort((a, b) => {
      if (sortBy === 'stock-asc') return a.stockCount - b.stockCount;
      if (sortBy === 'value-desc') return b.stockCount * b.unitPrice - a.stockCount * a.unitPrice;
      return a.name.localeCompare(b.name);
    });
  }, [items, search, selectedCategory, sortBy]);

  const totalUnits = items.reduce((sum, item) => sum + item.stockCount, 0);
  const lowStockCount = items.filter((item) => item.stockCount <= item.reorderThreshold).length;
  const totalValue = items.reduce((sum, item) => sum + item.stockCount * item.unitPrice, 0);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedSku = newSku.trim().toUpperCase();
    const trimmedSupplier = newSupplier.trim();
    const parsedStock = Number(newStock);
    const parsedThreshold = Number(newThreshold);
    const parsedPrice = Number(newPrice);

    if (!trimmedName || !trimmedSku || !trimmedSupplier) {
      setAddError('Name, SKU, and supplier are required.');
      return;
    }
    if (items.some((item) => item.sku.toLowerCase() === trimmedSku.toLowerCase())) {
      setAddError('An item with this SKU already exists.');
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
      sku: trimmedSku,
      category: newCategory,
      stockCount: Math.round(parsedStock),
      reorderThreshold: Math.round(parsedThreshold),
      unitPrice: Number(parsedPrice.toFixed(2)),
      supplier: trimmedSupplier,
    });

    setNewName('');
    setNewSku('');
    setNewStock('25');
    setNewThreshold('12');
    setNewPrice('60');
    setNewSupplier('');
    setAddError(null);
    setIsAdding(false);
  };

  return (
    <div className="h-full flex flex-col p-3.5 sm:p-7 md:p-8 overflow-hidden">
      {/* Slide Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 sm:gap-4 pb-2.5 sm:pb-5 border-b border-[#E2DDD5] shrink-0">
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="font-mono tabular-nums text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#78716C] whitespace-nowrap truncate">
              Slide 01 / Ledger{userLabel ? ` · ${userLabel}` : ''}
            </p>
            <h1 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[30px] sm:text-5xl text-[#1C1917] leading-[1.02] tracking-[-0.02em] mt-0.5 sm:mt-1">
              All Inventory
            </h1>
          </div>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="lg:hidden px-2.5 py-1.5 border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917] text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <LogOut className="h-3.5 w-3.5 stroke-[1.75]" />
              <span>Sign Out</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 sm:gap-5">
          <div className="flex items-center gap-4 sm:gap-6 border-l-0 sm:border-l border-[#E2DDD5] pl-0 sm:pl-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">SKUs</p>
              <p className="font-mono tabular-nums text-base sm:text-lg font-medium text-[#1C1917]">
                {items.length}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">Units</p>
              <p className="font-mono tabular-nums text-base sm:text-lg font-medium text-[#1C1917]">
                {totalUnits}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">Low Stock</p>
              <p
                className={`font-mono tabular-nums text-base sm:text-lg font-medium ${
                  lowStockCount > 0 ? 'text-[#C84B31]' : 'text-[#1C1917]'
                }`}
              >
                {lowStockCount}
              </p>
            </div>
            <div className="hidden sm:block">
              <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">Value</p>
              <p className="font-mono tabular-nums text-lg font-medium text-[#1C1917]">
                {formatCurrency(totalValue)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAddError(null);
                setIsAdding((prev) => !prev);
              }}
              className="px-3 sm:px-4 py-1.5 sm:py-2 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] text-xs font-medium tracking-[0.03em] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              {isAdding ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{isAdding ? 'Close Form' : 'New Card'}</span>
            </button>

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="hidden lg:inline-flex px-3 py-2 border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917] text-xs font-medium items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <LogOut className="h-3.5 w-3.5 stroke-[1.75]" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 sm:gap-3 py-2 sm:py-3 border-b border-[#E2DDD5] shrink-0">
        <div className="relative w-full lg:w-60 xl:w-64 shrink-0">
          <Search className="h-3.5 w-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="tactile-search"
            name="tactile-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU, or supplier..."
            className="w-full pl-9 pr-3 py-1.5 bg-[#F3F0EA] border border-[#E2DDD5] text-xs text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1C1917]"
          />
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 min-w-0">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 min-w-0">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2 py-1 text-[11px] border whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                    active
                      ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F5]'
                      : 'border-[#E2DDD5] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <select
            id="tactile-sort"
            name="tactile-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'stock-asc' | 'value-desc')}
            aria-label="Sort inventory"
            className="px-2 py-1 text-[11px] bg-[#FAF8F5] border border-[#E2DDD5] text-[#1C1917] focus:outline-none focus:border-[#1C1917] shrink-0"
          >
            <option value="name">Sort: A–Z</option>
            <option value="stock-asc">Sort: Lowest Stock</option>
            <option value="value-desc">Sort: Highest Value</option>
          </select>

          <div
            role="group"
            aria-label="View mode"
            className="inline-flex border border-[#E2DDD5] bg-[#F3F0EA] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => setViewMode('deck')}
              aria-pressed={viewMode === 'deck'}
              className={`px-2 py-1 text-[10px] font-mono uppercase tracking-[0.06em] flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === 'deck'
                  ? 'bg-[#1C1917] text-[#FAF8F5]'
                  : 'text-[#78716C] hover:text-[#1C1917]'
              }`}
            >
              <Layers className="h-3 w-3" />
              <span>3D Deck</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`px-2 py-1 text-[10px] font-mono uppercase tracking-[0.06em] flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#1C1917] text-[#FAF8F5]'
                  : 'text-[#78716C] hover:text-[#1C1917]'
              }`}
            >
              <LayoutGrid className="h-3 w-3" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline New Item Parchment Card Form */}
      {isAdding && (
        <form
          onSubmit={handleCreateSubmit}
          className="mt-4 p-4 bg-[#EFECE6] border border-[#E2DDD5] shrink-0 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
              New Inventory Entry
            </span>
            {addError && (
              <span className="text-[11px] text-[#C84B31] font-medium">{addError}</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input
              type="text"
              required
              placeholder="Item name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#E2DDD5] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
            />
            <input
              type="text"
              required
              placeholder="SKU (e.g. SKU-SPC-09)"
              value={newSku}
              onChange={(e) => setNewSku(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#FAF8F5] border border-[#E2DDD5] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#E2DDD5] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
            >
              {TACTILE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Supplier"
              value={newSupplier}
              onChange={(e) => setNewSupplier(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#E2DDD5] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
            />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="grid grid-cols-3 gap-2.5 w-full sm:w-auto">
              <label className="block min-w-0">
                <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                  Stock
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="w-full sm:w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#FAF8F5] border border-[#E2DDD5] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                />
              </label>
              <label className="block min-w-0">
                <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                  Reorder
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(e.target.value)}
                  className="w-full sm:w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#FAF8F5] border border-[#E2DDD5] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                />
              </label>
              <label className="block min-w-0">
                <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                  Unit Price
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="w-full sm:w-28 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#FAF8F5] border border-[#E2DDD5] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                />
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 text-xs border border-[#E2DDD5] bg-[#FAF8F5] text-[#1C1917] hover:bg-[#F3F0EA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs border border-[#C84B31] bg-[#C84B31] text-[#FAF8F5] hover:opacity-90 font-medium cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 3D Fanned Deck OR Scrollable Index Card Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-2 sm:py-3 pr-1">
        {filteredItems.length === 0 ? (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center border border-[#E2DDD5] bg-[#F3F0EA] p-8 text-center">
            <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917]">
              No matching index cards
            </p>
            <p className="text-xs text-[#78716C] mt-1">
              Adjust your search terms or category filter.
            </p>
          </div>
        ) : viewMode === 'deck' ? (
          <FanDeckView
            items={filteredItems}
            onSelect={onSelect}
            onAdjust={onAdjust}
            onUpdate={onUpdate}
            onDelete={onDelete}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 pb-2 pr-2">
            {filteredItems.map((item) => (
              <InventoryIndexCard
                key={item.id}
                item={item}
                onSelect={onSelect}
                onAdjust={onAdjust}
                onUpdate={onUpdate}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom Slide Cue */}
      <footer className="pt-3 border-t border-[#E2DDD5] flex items-center justify-between text-[11px] text-[#78716C] shrink-0">
        <span className="font-mono tabular-nums">
          Showing {filteredItems.length} of {items.length} cards
        </span>
        <button
          type="button"
          onClick={onJumpNext}
          className="inline-flex items-center gap-1.5 text-[#1C1917] hover:opacity-75 cursor-pointer transition-opacity"
        >
          <span>Low Stock Watchlist</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </footer>
    </div>
  );
}
