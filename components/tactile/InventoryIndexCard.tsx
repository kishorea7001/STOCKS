'use client';

import React, { useState, useRef } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  Pencil,
  Plus,
  Minus,
  Trash2,
  Check,
  X,
  RotateCcw,
} from 'lucide-react';
import {
  TactileInventoryItem,
  formatCurrency,
} from '@/lib/tactile-store';

export interface InventoryIndexCardProps {
  item: TactileInventoryItem;
  onSelect?: (itemId: string) => void;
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
  showRestockButton?: boolean;
}

/**
 * Interactive 3D Flippable Matte Index Card ("Warm Paper & Editorial Craft").
 * - Pointer-driven 3D tilt (`rotateX` / `rotateY` ±10deg) with spring physics
 * - Real Z-axis parallax layers inside the card (`translateZ` on header, serif title, stock count, Edit button)
 * - Stacked crisp cardstock backing edges (0px blur, solid paper tones — zero blurry shadows)
 * - Spring 180deg Y-axis flip to Warm Parchment (#EFECE6) back face (`stiffness: 260, damping: 24`)
 * - Terracotta (#C84B31) is reserved strictly for low-stock warnings and Save buttons.
 */
export function InventoryIndexCard({
  item,
  onSelect,
  onAdjust,
  onUpdate,
  onDelete,
  showRestockButton = false,
}: InventoryIndexCardProps) {
  const cardStageRef = useRef<HTMLDivElement>(null);

  const [isFlipped, setIsFlipped] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [draftName, setDraftName] = useState(item.name);
  const [draftStock, setDraftStock] = useState(item.stockCount);
  const [draftThreshold, setDraftThreshold] = useState(String(item.reorderThreshold));
  const [draftPrice, setDraftPrice] = useState(String(item.unitPrice));
  const [formError, setFormError] = useState<string | null>(null);

  // Pointer-driven 3D tilt motion values (desktop hover only)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const tiltRotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [10, -10]), {
    stiffness: 280,
    damping: 26,
  });
  const tiltRotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 280,
    damping: 26,
  });
  const stackShiftX = useSpring(useTransform(pointerX, [-0.5, 0.5], [8, 2]), {
    stiffness: 260,
    damping: 26,
  });
  const stackShiftY = useSpring(useTransform(pointerY, [-0.5, 0.5], [8, 2]), {
    stiffness: 260,
    damping: 26,
  });

  const isLowStock = item.stockCount <= item.reorderThreshold;
  const deficit = Math.max(0, item.reorderThreshold - item.stockCount);
  const restockTarget = Math.max(deficit + 10, item.reorderThreshold * 2 - item.stockCount);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFlipped || e.pointerType === 'touch') return;
    const rect = cardStageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(Math.max(-0.5, Math.min(0.5, normX)));
    pointerY.set(Math.max(-0.5, Math.min(0.5, normY)));
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleFlipToEdit = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    pointerX.set(0);
    pointerY.set(0);
    setDraftName(item.name);
    setDraftStock(item.stockCount);
    setDraftThreshold(String(item.reorderThreshold));
    setDraftPrice(String(item.unitPrice));
    setFormError(null);
    setConfirmDelete(false);
    setIsFlipped(true);
  };

  const handleCancel = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation();
    setFormError(null);
    setConfirmDelete(false);
    setIsFlipped(false);
  };

  const handleStepDraft = (delta: number) => {
    setDraftStock((prev) => Math.max(0, prev + delta));
    setFormError(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const trimmedName = draftName.trim();
    const parsedThreshold = Number(draftThreshold);
    const parsedPrice = Number(draftPrice);

    if (!trimmedName) {
      setFormError('Item name is required.');
      return;
    }
    if (!Number.isFinite(draftStock) || draftStock < 0) {
      setFormError('Stock count must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(parsedThreshold) || parsedThreshold < 0) {
      setFormError('Reorder threshold must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Unit price must be 0 or greater.');
      return;
    }

    const nextStock = Math.round(draftStock);
    const nextThreshold = Math.round(parsedThreshold);
    const nextPrice = Number(parsedPrice.toFixed(2));

    const changes: string[] = [];
    if (trimmedName !== item.name) {
      changes.push(`renamed "${item.name}" → "${trimmedName}"`);
    }
    if (nextStock !== item.stockCount) {
      const diff = nextStock - item.stockCount;
      changes.push(`stock ${diff > 0 ? '+' : ''}${diff}`);
    }
    if (nextThreshold !== item.reorderThreshold) {
      changes.push(`threshold ${item.reorderThreshold} → ${nextThreshold}`);
    }
    if (nextPrice !== item.unitPrice) {
      changes.push(`price ${formatCurrency(item.unitPrice)} → ${formatCurrency(nextPrice)}`);
    }

    onUpdate(
      item.id,
      {
        name: trimmedName,
        category: item.category,
        supplier: item.supplier,
        stockCount: nextStock,
        reorderThreshold: nextThreshold,
        unitPrice: nextPrice,
      },
      changes.length > 0
        ? `Saved card edit (${changes.join(', ')}).`
        : `Saved card (${trimmedName}) with no changes.`
    );

    setIsFlipped(false);
  };

  return (
    <div
      ref={cardStageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: '1200px' }}
      className="relative h-full min-h-[272px] sm:min-h-[292px] group"
    >
      {/* Solid matte cardstock thickness edge (0px blur, shifts subtly opposite pointer tilt) */}
      <motion.div
        aria-hidden="true"
        style={{
          x: isFlipped ? 4 : stackShiftX,
          y: isFlipped ? 4 : stackShiftY,
        }}
        className="absolute inset-0 bg-[#DFD9CE] border border-[#D4CEC2] pointer-events-none"
      />

      {/* Outer tilt wrapper (desktop pointer tilt only; zero whileTap Z shift so buttons always click cleanly) */}
      <motion.div
        style={{
          rotateX: isFlipped ? 0 : tiltRotateX,
          rotateY: isFlipped ? 0 : tiltRotateY,
          transformStyle: 'preserve-3d',
        }}
        className="relative h-full w-full will-change-transform"
      >
        {/* Inner flip stage (180deg spring flip on Y-axis) */}
        <motion.div
          initial={false}
          animate={{
            rotateY: isFlipped ? 180 : 0,
            z: isFlipped ? 26 : 0,
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative h-full w-full"
        >
          {/* Front Face — Alabaster Paper (#FAF8F5) */}
          <article
            role="button"
            tabIndex={isFlipped ? -1 : 0}
            onClick={() => {
              if (!isFlipped) onSelect?.(item.id);
            }}
            onKeyDown={(e) => {
              if (isFlipped || e.target !== e.currentTarget) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect?.(item.id);
              }
            }}
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'translateZ(1px)',
            }}
            className={`relative h-full w-full flex flex-col justify-between p-4 sm:p-5 bg-[#FAF8F5] border border-[#D8D2C8] group-hover:border-[#1C1917] focus:outline-none focus:border-[#1C1917] transition-colors cursor-pointer ${
              isFlipped ? 'pointer-events-none' : ''
            }`}
          >
            {/* Top Row: Category Tag + Circular Edit Button */}
            <div className="relative z-20 flex items-center justify-between gap-3">
              <span className="inline-block px-2 py-0.5 border border-[#E2DDD5] bg-[#F3F0EA] text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                {item.category}
              </span>

              <button
                type="button"
                onClick={handleFlipToEdit}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                aria-label={`Edit ${item.name}`}
                title={`Edit ${item.name}`}
                className="relative z-20 h-9 w-9 rounded-full border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] active:scale-95 flex items-center justify-center cursor-pointer transition-all shrink-0 touch-manipulation"
              >
                <Pencil className="h-3.5 w-3.5 stroke-[1.75] pointer-events-none" />
              </button>
            </div>

            {/* Center: Serif Item Name + Supplier (no SKU codes) */}
            <div className="my-2.5 sm:my-4">
              <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[23px] sm:text-[26px] leading-[1.12] text-[#1C1917] tracking-[-0.015em]">
                {item.name}
              </h3>
              <p className="text-[11px] text-[#78716C] mt-1 truncate">
                {item.supplier}
              </p>
            </div>

            {/* Bottom: Tabular Stock Count + Threshold + Watchlist Restock */}
            <div className="relative z-20 pt-3 border-t border-[#E2DDD5] space-y-2.5">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                    Stock Count
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono tabular-nums text-2xl font-medium text-[#1C1917] leading-none">
                      {item.stockCount}
                    </span>
                    {isLowStock && (
                      <span
                        className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.06em] text-[#C84B31]"
                        title={`Low stock: at or below reorder threshold (${item.reorderThreshold})`}
                      >
                        <span className="h-2 w-2 rounded-full bg-[#C84B31] shrink-0" />
                        Low
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                    Threshold
                  </p>
                  <p className="font-mono tabular-nums text-sm text-[#78716C] mt-0.5">
                    {item.reorderThreshold}
                  </p>
                </div>
              </div>

              {showRestockButton && isLowStock && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAdjust(
                      item.id,
                      restockTarget,
                      `Restocked watchlist item (+${restockTarget} units to clear low-stock alert).`
                    );
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  className="relative z-20 w-full py-2 px-3 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] active:scale-[0.98] text-xs font-medium tracking-[0.02em] flex items-center justify-center gap-1.5 cursor-pointer transition-all touch-manipulation"
                >
                  <RotateCcw className="h-3.5 w-3.5 pointer-events-none" />
                  <span>Restock +{restockTarget} units</span>
                </button>
              )}
            </div>
          </article>

          {/* Back Face — Warm Parchment (#EFECE6), rotated 180deg on Y-axis */}
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg) translateZ(1px)',
            }}
            className={`absolute inset-0 h-full w-full flex flex-col justify-between p-3.5 sm:p-4 bg-[#EFECE6] border border-[#1C1917] overflow-hidden ${
              isFlipped ? '' : 'pointer-events-none'
            }`}
          >
            {/* Back Header */}
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#D8D2C8] shrink-0">
              <div className="min-w-0">
                <p className="font-mono tabular-nums text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                  Edit Item · {item.category}
                </p>
              </div>

              {confirmDelete ? (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="h-7 px-2 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] text-[10px] font-mono uppercase cursor-pointer flex items-center gap-0.5 touch-manipulation"
                  >
                    <Check className="h-3 w-3 pointer-events-none" />
                    Del
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    aria-label="Cancel remove"
                    className="h-7 w-7 border border-[#E2DDD5] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917] cursor-pointer flex items-center justify-center touch-manipulation"
                  >
                    <X className="h-3.5 w-3.5 pointer-events-none" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label={`Delete ${item.name}`}
                  title="Delete card"
                  className="h-7 w-7 border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] cursor-pointer flex items-center justify-center transition-colors shrink-0 touch-manipulation"
                >
                  <Trash2 className="h-3.5 w-3.5 pointer-events-none" />
                </button>
              )}
            </div>

            {/* Back Body: Editable Item Name, -1/+1 Stock Steppers, Unit Price, Reorder Min */}
            <div className="space-y-2 my-1.5">
              {formError && (
                <p className="text-[10px] text-[#C84B31] border border-[#C84B31] px-2 py-0.5 bg-[#FAF8F5]">
                  {formError}
                </p>
              )}

              <label className="block min-w-0">
                <span className="block text-[10px] uppercase tracking-[0.06em] text-[#78716C] mb-0.5">
                  Item Name
                </span>
                <input
                  id={`name-${item.id}`}
                  name={`name-${item.id}`}
                  type="text"
                  required
                  value={draftName}
                  onChange={(e) => {
                    setDraftName(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Enter item name"
                  className="w-full px-2 py-1 text-xs font-medium bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                />
              </label>

              <div>
                <span className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-0.5">
                  Stock Count
                </span>
                <div className="flex items-center justify-between gap-2 border border-[#D8D2C8] bg-[#FAF8F5] p-1">
                  <button
                    type="button"
                    onClick={() => handleStepDraft(-1)}
                    disabled={draftStock <= 0}
                    aria-label="Decrease stock by 1"
                    className="h-7 px-2.5 border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917] hover:bg-[#E2DDD5] disabled:opacity-40 font-mono tabular-nums text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors touch-manipulation"
                  >
                    <Minus className="h-3 w-3 pointer-events-none" />
                    <span>1</span>
                  </button>
                  <span className="font-mono tabular-nums text-base font-medium text-[#1C1917]">
                    {draftStock}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStepDraft(1)}
                    aria-label="Increase stock by 1"
                    className="h-7 px-2.5 border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917] hover:bg-[#E2DDD5] font-mono tabular-nums text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors touch-manipulation"
                  >
                    <Plus className="h-3 w-3 pointer-events-none" />
                    <span>1</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block min-w-0">
                  <span className="block text-[10px] uppercase tracking-[0.06em] text-[#78716C] mb-0.5 whitespace-nowrap truncate">
                    Unit Price (₹)
                  </span>
                  <input
                    id={`price-${item.id}`}
                    name={`price-${item.id}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={draftPrice}
                    onChange={(e) => setDraftPrice(e.target.value)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </label>

                <label className="block min-w-0">
                  <span className="block text-[10px] uppercase tracking-[0.06em] text-[#78716C] mb-0.5 whitespace-nowrap truncate">
                    Reorder Min
                  </span>
                  <input
                    id={`threshold-${item.id}`}
                    name={`threshold-${item.id}`}
                    type="number"
                    min="0"
                    step="1"
                    value={draftThreshold}
                    onChange={(e) => setDraftThreshold(e.target.value)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </label>
              </div>
            </div>

            {/* Back Footer: Cancel / Save */}
            <div className="pt-1.5 border-t border-[#D8D2C8] flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 text-xs border border-[#D8D2C8] bg-[#FAF8F5] text-[#1C1917] hover:bg-[#F3F0EA] cursor-pointer transition-colors touch-manipulation"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs border border-[#C84B31] bg-[#C84B31] text-[#FAF8F5] hover:opacity-90 font-medium cursor-pointer transition-opacity touch-manipulation"
              >
                Save
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </div>
  );
}
