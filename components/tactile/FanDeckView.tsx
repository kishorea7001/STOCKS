'use client';

import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TactileInventoryItem } from '@/lib/tactile-store';
import { InventoryIndexCard } from './InventoryIndexCard';

export interface FanDeckViewProps {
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
  onDelete: (itemId: string) => void;
}

/**
 * Interactive 3D Fanned Rolodex / Filing Deck View.
 * Supports:
 * - Mouse click-and-drag AND mobile touch swipe (unified Pointer Events with live 3D drag pivot)
 * - Horizontal trackpad / wheel gestures
 * - ArrowLeft / ArrowRight keyboard navigation
 * - Direct click/tap on any side card to rotate it forward
 * - Solid opaque matte cardstock faces (zero transparent text bleed-through)
 * - Scrubber bar strictly separated below the 3D stage so cards never overlap controls
 */
export function FanDeckView({
  items,
  onSelect,
  onAdjust,
  onUpdate,
  onDelete,
}: FanDeckViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCompact, setIsCompact] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    swiping: boolean;
    captured: boolean;
  } | null>(null);
  const didSwipeRef = useRef(false);
  const lastWheelStepRef = useRef(0);

  const dragX = useMotionValue(0);
  const dragRotateY = useTransform(dragX, [-220, 0, 220], [16, 0, -16]);

  useEffect(() => {
    const updateWidth = () => {
      setIsCompact(window.innerWidth < 640);
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || items.length === 0) return;

    const handleNativeWheel = (e: WheelEvent) => {
      // Only capture intentional horizontal trackpad/wheel gestures; let vertical scroll pass through
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 16) return;
      const now = Date.now();
      if (now - lastWheelStepRef.current < 260) return;
      lastWheelStepRef.current = now;
      e.preventDefault();
      const delta = e.deltaX > 0 ? 1 : -1;
      setActiveIndex((prev) => (prev + delta + items.length) % items.length);
    };

    stage.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleNativeWheel);
  }, [items.length]);

  const clampedIndex = Math.min(activeIndex, Math.max(0, items.length - 1));

  if (items.length === 0) return null;

  const step = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + items.length) % items.length);
  };

  const resetDrag = () => {
    setIsDragging(false);
    animate(dragX, 0, { type: 'spring', stiffness: 320, damping: 28 });
  };

  const isInteractiveTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest('button, input, select, textarea, a, form'));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only primary mouse button or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (isInteractiveTarget(e.target)) return;

    didSwipeRef.current = false;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      swiping: false,
      captured: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (!state.swiping) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.05) {
        state.swiping = true;
        didSwipeRef.current = true;
        setIsDragging(true);
        try {
          stageRef.current?.setPointerCapture(e.pointerId);
          state.captured = true;
        } catch {
          // Ignore capture failures on synthetic events
        }
      } else {
        return;
      }
    }

    const clampedDx = Math.max(-220, Math.min(220, dx));
    dragX.set(clampedDx);
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    dragStateRef.current = null;

    if (state.captured) {
      try {
        stageRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
    }

    const dx = e.clientX - state.startX;
    if (!cancelled && state.swiping && Math.abs(dx) >= 40) {
      const count = Math.max(1, Math.min(3, Math.round(Math.abs(dx) / 145)));
      step(dx < 0 ? count : -count);
    }

    resetDrag();

    if (didSwipeRef.current) {
      window.setTimeout(() => {
        didSwipeRef.current = false;
      }, 90);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isInteractiveTarget(e.target)) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    }
  };

  const formattedCurrent = String(clampedIndex + 1).padStart(2, '0');
  const formattedTotal = String(items.length).padStart(2, '0');

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="3D inventory card deck. Drag, swipe, or use arrow keys to navigate."
      className="min-h-full w-full flex flex-col items-center justify-center py-2 sm:py-3 select-none focus:outline-none"
    >
      {/* 3D Perspective Rolodex Stage — shrink-0 prevents cards from colliding with controls below */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointer(e, false)}
        onPointerCancel={(e) => finishPointer(e, true)}
        onDragStart={(e) => e.preventDefault()}
        style={{
          perspective: isCompact ? '1050px' : '1450px',
          transformStyle: 'preserve-3d',
        }}
        className={`relative z-10 shrink-0 w-full h-[266px] sm:h-[324px] flex items-center justify-center overflow-visible touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <motion.div
          style={{
            x: dragX,
            rotateY: dragRotateY,
            transformStyle: 'preserve-3d',
          }}
          className="relative w-full h-full flex items-center justify-center"
        >
          {items.map((item, idx) => {
            let offset = idx - clampedIndex;
            // Shortest circular distance for smooth endless rolodex looping
            if (offset > items.length / 2) offset -= items.length;
            if (offset < -items.length / 2) offset += items.length;

            const abs = Math.abs(offset);
            const maxVisibleOffset = isCompact ? 2 : 3;
            if (abs > maxVisibleOffset) return null;

            const isCenter = offset === 0;
            const rotateY = offset * (isCompact ? -28 : -20);
            const rotateZ = offset * (isCompact ? 2.6 : 2);
            const translateX = offset * (isCompact ? 74 : 185);
            const translateZ = -abs * (isCompact ? 130 : 105);
            const scale = isCenter ? (isCompact ? 0.99 : 1.02) : Math.max(0.74, 1 - abs * 0.09);
            const scrimOpacity = isCenter ? 0 : Math.min(0.16, abs * 0.055);

            return (
              <motion.div
                key={item.id}
                initial={false}
                animate={{
                  x: translateX,
                  z: translateZ,
                  rotateY,
                  rotateZ,
                  scale,
                }}
                transition={{ type: 'spring', stiffness: 230, damping: 25 }}
                style={{
                  zIndex: 40 - abs * 6,
                  transformStyle: 'preserve-3d',
                }}
                onClick={() => {
                  if (didSwipeRef.current) return;
                  if (!isCenter) setActiveIndex(idx);
                }}
                className={`absolute w-[232px] sm:w-[292px] h-[248px] sm:h-[282px] ${
                  isCenter ? '' : 'cursor-pointer'
                }`}
              >
                {/* Keep card surface 100% opaque — matte depth scrim prevents text bleed-through */}
                <div
                  className={
                    isCenter
                      ? 'relative h-full w-full'
                      : 'relative h-full w-full pointer-events-none'
                  }
                >
                  <InventoryIndexCard
                    item={item}
                    onSelect={
                      isCenter
                        ? (id) => {
                            if (didSwipeRef.current) return;
                            onSelect(id);
                          }
                        : undefined
                    }
                    onAdjust={onAdjust}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                  />

                  {scrimOpacity > 0 && (
                    <div
                      aria-hidden="true"
                      style={{
                        opacity: scrimOpacity,
                        transform: 'translateZ(30px)',
                      }}
                      className="pointer-events-none absolute inset-0 bg-[#1C1917]"
                    />
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* Deck Scrubber Controls — pinned strictly below the 3D stage */}
      <div
        style={{ boxShadow: '3px 3px 0px #DFD9CE' }}
        className="relative z-50 shrink-0 mt-3 sm:mt-6 flex items-center gap-4 border border-[#D8D2C8] bg-[#FAF8F5] px-3 py-1.5"
      >
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous card"
          className="h-7 w-7 border border-[#D8D2C8] bg-[#F3F0EA] text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <span className="font-mono tabular-nums text-[11px] tracking-[0.1em] text-[#1C1917] min-w-[72px] text-center">
          {formattedCurrent} / {formattedTotal}
        </span>

        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next card"
          className="h-7 w-7 border border-[#D8D2C8] bg-[#F3F0EA] text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <p className="relative z-50 shrink-0 text-[10px] sm:text-[11px] text-[#78716C] mt-2 sm:mt-2.5 text-center px-2">
        Drag, swipe, or tap side cards · Tap center to inspect · Pencil flips 180°
      </p>
    </div>
  );
}
