'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Minus,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  ProductArtwork,
  compressImageFileToDataUrl,
  getSavedProductPhoto,
  saveProductPhoto,
} from './ProductArtwork';

export interface MobileCatalogItem {
  id: string;
  name: string;
  category: string;
  stockCount: number;
  reorderThreshold: number;
  unitPrice: number;
  unit: string;
  supplier?: string;
  lastUpdated?: string;
}

export interface MobileItemHistoryEntry {
  id: string;
  label: string;
  delta?: number;
  timestamp: string;
}

export interface MobileItemDetailSheetProps {
  item: MobileCatalogItem | null;
  categories: string[];
  history: MobileItemHistoryEntry[];
  onClose: () => void;
  onSaveItem: (
    itemId: string,
    updates: {
      name: string;
      category: string;
      stockCount: number;
      reorderThreshold: number;
      unitPrice: number;
      supplier: string;
    }
  ) => Promise<void> | void;
  onDeleteItem: (itemId: string) => Promise<void> | void;
  supportsThreshold?: boolean;
  supportsSupplier?: boolean;
}

const QUICK_RESTOCK = [5, 10, 25] as const;

/**
 * Full-screen mobile Item Details panel styled directly after the Stockroom mobile UI:
 * - Top bar (`←` back button + centered "Item details" + Edit specs / Delete controls)
 * - Large clean product visual frame with `Change photo` pill & terracotta camera button
 * - Item title + `In stock` / `Low stock` pill + category/price tags
 * - Large `-` [qty] `+` stepper + quick restock chips
 * - Full-width terracotta `#C84B31` "Save changes" CTA
 */
export function MobileItemDetailSheet(props: MobileItemDetailSheetProps) {
  if (!props.item) return null;
  return <MobileItemDetailContent key={props.item.id} {...props} item={props.item} />;
}

function MobileItemDetailContent({
  item,
  categories,
  history,
  onClose,
  onSaveItem,
  onDeleteItem,
  supportsThreshold = true,
  supportsSupplier = true,
}: Omit<MobileItemDetailSheetProps, 'item'> & { item: MobileCatalogItem }) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [draftStock, setDraftStock] = useState(item.stockCount);
  const [draftName, setDraftName] = useState(item.name);
  const [draftCategory, setDraftCategory] = useState(item.category);
  const [draftThreshold, setDraftThreshold] = useState(String(item.reorderThreshold));
  const [draftPrice, setDraftPrice] = useState(String(item.unitPrice));
  const [draftSupplier, setDraftSupplier] = useState(item.supplier ?? 'Direct Vendor');
  const [isEditingSpecs, setIsEditingSpecs] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(() =>
    getSavedProductPhoto(item.id, item.name)
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isOut = draftStock <= 0;
  const isLow = draftStock <= (Number(draftThreshold) || item.reorderThreshold);
  const parsedThreshold = Math.max(0, Number(draftThreshold) || 0);
  const parsedPrice = Math.max(0, Number(draftPrice) || 0);

  const meterMax = Math.max(draftStock, parsedThreshold * 2, 20);
  const stockPct = Math.min(100, Math.max(0, (draftStock / meterMax) * 100));
  const thresholdPct = Math.min(100, Math.max(0, (parsedThreshold / meterMax) * 100));

  const handlePhotoPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file);
      saveProductPhoto(item.id, item.name, compressed);
      setPhotoUrl(compressed);
    } catch {
      setErrorMsg('Could not read that image. Try a JPG or PNG photo.');
    }
  };

  const handleRemovePhoto = () => {
    saveProductPhoto(item.id, item.name, null);
    setPhotoUrl(null);
  };

  const handleSave = async () => {
    const cleanName = draftName.trim();
    if (!cleanName) {
      setErrorMsg('Item name cannot be empty.');
      return;
    }
    if (!Number.isFinite(draftStock) || draftStock < 0) {
      setErrorMsg('Quantity must be 0 or more.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setErrorMsg('Price must be 0 or more.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      await onSaveItem(item.id, {
        name: cleanName,
        category: draftCategory.trim() || item.category,
        stockCount: Number(draftStock.toFixed(3)),
        reorderThreshold: Math.round(parsedThreshold),
        unitPrice: Number(parsedPrice.toFixed(2)),
        supplier: draftSupplier.trim() || item.supplier || 'Direct Vendor',
      });
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await onDeleteItem(item.id);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove item.');
      setSaving(false);
    }
  };

  const categoryChoices = Array.from(
    new Set([...categories.filter((c) => c !== 'All'), item.category])
  );

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#FAF8F5] text-[#1C1917] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-item-detail-heading"
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 py-3.5 border-b border-[#E2DDD5] bg-[#FAF8F5] shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to inventory"
          className="h-9 w-9 rounded-full border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917] flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <h2
          id="mobile-item-detail-heading"
          className="text-sm font-semibold tracking-[-0.01em] text-[#1C1917]"
        >
          Item details
        </h2>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsEditingSpecs((prev) => !prev)}
            aria-label="Edit item name, price and category"
            className={`h-9 w-9 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
              isEditingSpecs
                ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F5]'
                : 'border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917]'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete((prev) => !prev)}
            aria-label="Delete item"
            className="h-9 w-9 rounded-full border border-[#E2DDD5] bg-[#F3F0EA] text-[#78716C] hover:text-[#C84B31] flex items-center justify-center cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Scrollable Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-6 space-y-4">
        {errorMsg && (
          <div className="flex items-center gap-2 px-3 py-2 border border-[#C84B31] bg-[#EFECE6] rounded-xl text-xs text-[#C84B31]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {confirmDelete && (
          <div className="p-3.5 rounded-xl border border-[#C84B31] bg-[#EFECE6] flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#1C1917]">
              Remove &ldquo;{item.name}&rdquo; from active catalog?
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1 rounded-lg border border-[#E2DDD5] bg-[#FAF8F5] text-xs text-[#78716C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="px-2.5 py-1 rounded-lg bg-[#C84B31] text-[#FAF8F5] text-xs font-medium cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Product Artwork / Photo Box (matches Stockroom right screen) */}
        <div className="relative w-full aspect-[4/3] max-h-[250px] bg-[#F3F0EA] border border-[#E2DDD5] rounded-2xl overflow-hidden flex items-center justify-center">
          <ProductArtwork
            name={draftName || item.name}
            category={draftCategory || item.category}
            customPhotoUrl={photoUrl}
            className="w-32 h-32"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoPicked}
            className="hidden"
          />

          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            {photoUrl && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                aria-label="Reset custom photo"
                className="h-9 w-9 rounded-full bg-[#FAF8F5] border border-[#E2DDD5] text-[#78716C] flex items-center justify-center cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-full bg-[#FAF8F5] border border-[#E2DDD5] text-xs font-medium text-[#1C1917] cursor-pointer"
            >
              Change photo
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Capture or upload product photo"
              className="h-10 w-10 rounded-full bg-[#C84B31] text-[#FAF8F5] flex items-center justify-center cursor-pointer"
            >
              <Camera className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Item Heading + Status Pills */}
        <div>
          <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl leading-[1.08] tracking-[-0.02em] text-[#1C1917]">
            {draftName || item.name}
          </h3>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium border ${
                isOut || isLow
                  ? 'bg-[#EFECE6] border-[#C84B31] text-[#C84B31]'
                  : 'bg-[#F3F0EA] border-[#E2DDD5] text-[#1C1917]'
              }`}
            >
              {isOut ? 'Out of stock' : isLow ? 'Low stock' : 'In stock'}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-medium bg-[#FAF8F5] border border-[#E2DDD5] text-[#78716C]">
              {draftCategory || item.category}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-mono tabular-nums bg-[#FAF8F5] border border-[#E2DDD5] text-[#1C1917]">
              ₹{parsedPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Optional Editable Details (Name, Price, Category, Threshold, Supplier) */}
        {isEditingSpecs && (
          <div className="p-3.5 rounded-2xl bg-[#EFECE6] border border-[#E2DDD5] space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                Edit Details
              </span>
              <button
                type="button"
                onClick={() => setIsEditingSpecs(false)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1C1917] cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" /> Done
              </button>
            </div>

            <label className="block">
              <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                Item Name
              </span>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                  Unit Price (₹)
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={draftPrice}
                  onChange={(e) => setDraftPrice(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] text-sm font-mono tabular-nums text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                />
              </label>

              <label className="block">
                <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                  Category
                </span>
                <select
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                >
                  {categoryChoices.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {(supportsThreshold || supportsSupplier) && (
              <div className="grid grid-cols-2 gap-2.5">
                {supportsThreshold && (
                  <label className="block">
                    <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                      Reorder Min
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={draftThreshold}
                      onChange={(e) => setDraftThreshold(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] text-sm font-mono tabular-nums text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                    />
                  </label>
                )}
                {supportsSupplier && (
                  <label className="block">
                    <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                      Supplier
                    </span>
                    <input
                      type="text"
                      value={draftSupplier}
                      onChange={(e) => setDraftSupplier(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                    />
                  </label>
                )}
              </div>
            )}
          </div>
        )}

        {/* Quantity Stepper Card (matches Stockroom screen 3) */}
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-[#78716C]">Quantity</p>
          <div className="flex items-center justify-between px-3 py-2.5 rounded-2xl border border-[#E2DDD5] bg-[#FAF8F5]">
            <button
              type="button"
              onClick={() => setDraftStock((s) => Math.max(0, Number((s - 1).toFixed(3))))}
              aria-label="Decrease stock by 1"
              className="h-10 w-10 rounded-xl border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917] flex items-center justify-center active:scale-[0.97] cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>

            <div className="text-center">
              <span className="font-mono tabular-nums text-2xl font-semibold text-[#1C1917]">
                {draftStock}
              </span>{' '}
              <span className="text-sm text-[#78716C]">{item.unit || 'units'}</span>
            </div>

            <button
              type="button"
              onClick={() => setDraftStock((s) => Number((s + 1).toFixed(3)))}
              aria-label="Increase stock by 1"
              className="h-10 w-10 rounded-xl border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917] flex items-center justify-center active:scale-[0.97] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {QUICK_RESTOCK.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setDraftStock((s) => Number((s + amt).toFixed(3)))}
                className="flex-1 py-1.5 rounded-xl border border-[#E2DDD5] bg-[#F3F0EA] text-xs font-mono tabular-nums text-[#1C1917] hover:border-[#1C1917] cursor-pointer"
              >
                +{amt}
              </button>
            ))}
          </div>
        </div>

        {/* Stock Level Meter */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px] text-[#78716C]">
            <span>Stock Level vs. Reorder Min ({parsedThreshold})</span>
            <span className="font-mono tabular-nums">
              ₹{(draftStock * parsedPrice).toLocaleString('en-IN', { maximumFractionDigits: 0 })} value
            </span>
          </div>
          <div className="relative h-2.5 w-full bg-[#EFECE6] border border-[#E2DDD5] rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${isLow ? 'bg-[#C84B31]' : 'bg-[#1C1917]'}`}
              style={{ width: `${stockPct}%` }}
            />
            <div
              aria-hidden="true"
              style={{ left: `${thresholdPct}%` }}
              className="absolute top-0 bottom-0 w-[2px] bg-[#C84B31]"
            />
          </div>
        </div>

        {/* Item History */}
        {history.length > 0 && (
          <div className="pt-2 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
              Recent Ledger History
            </p>
            <ul className="divide-y divide-[#E2DDD5] border border-[#E2DDD5] rounded-xl bg-[#FAF8F5]">
              {history.slice(0, 6).map((h) => (
                <li key={h.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#1C1917] truncate">{h.label}</span>
                  {h.delta !== undefined && h.delta !== 0 && (
                    <span
                      className={`font-mono tabular-nums shrink-0 ${
                        h.delta < 0 ? 'text-[#C84B31]' : 'text-[#1C1917]'
                      }`}
                    >
                      {h.delta > 0 ? `+${h.delta}` : h.delta}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Bottom Sticky Save Changes Button */}
      <footer
        style={{ paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))' }}
        className="px-4 pt-3 border-t border-[#E2DDD5] bg-[#FAF8F5] shrink-0"
      >
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="w-full py-3.5 rounded-xl bg-[#C84B31] text-[#FAF8F5] text-sm font-semibold active:scale-[0.99] disabled:opacity-50 cursor-pointer transition-all"
        >
          {saving ? 'Saving changes…' : 'Save changes'}
        </button>
      </footer>
    </div>
  );
}
