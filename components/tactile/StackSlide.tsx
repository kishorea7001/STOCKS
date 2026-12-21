'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

export interface StackSlideProps {
  id: string;
  index: number;
  isLast?: boolean;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}

/**
 * True 3D Physical Card-Stack Slide.
 * - Transparent outer sticky stage lets the receding previous slide remain visible in 3D space.
 * - Outgoing slide tilts backward in perspective (`rotateX: 0 -> 14deg`), recedes along Z
 *   (`scale: 1 -> 0.87`), lifts up (`y: 0 -> -58px`), and dims behind a flat matte scrim.
 * - Layered offset cardstock edges (0px blur, solid matte paper tones) give unmistakable thickness.
 */
export function StackSlide({
  id,
  index,
  isLast = false,
  scrollContainerRef,
  children,
}: StackSlideProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: wrapperRef,
    offset: ['start start', 'end start'],
  });

  // Incoming glide when this slide enters from below (only for slides 2 & 3)
  const { scrollYProgress: enterProgress } = useScroll({
    container: scrollContainerRef,
    target: wrapperRef,
    offset: ['start end', 'start start'],
  });

  const outScale = useTransform(scrollYProgress, [0, 1], isLast ? [1, 1] : [1, 0.87]);
  const outY = useTransform(scrollYProgress, [0, 1], isLast ? [0, 0] : [0, -58]);
  const outRotateX = useTransform(scrollYProgress, [0, 1], isLast ? [0, 0] : [0, 14]);
  const dimOpacity = useTransform(scrollYProgress, [0, 1], isLast ? [0, 0] : [0, 0.22]);

  const inRotateX = useTransform(enterProgress, [0, 1], index === 0 ? [0, 0] : [-10, 0]);
  const inScale = useTransform(enterProgress, [0, 1], index === 0 ? [1, 1] : [0.95, 1]);

  const combinedScale = useTransform(
    [inScale, outScale],
    ([inc, out]) => Number(inc) * Number(out)
  );
  const combinedRotateX = useTransform(
    [inRotateX, outRotateX],
    ([inc, out]) => Number(inc) + Number(out)
  );

  return (
    <div
      id={id}
      ref={wrapperRef}
      style={{
        zIndex: (index + 1) * 10,
      }}
      className={`relative w-full [perspective:1100px] sm:[perspective:1600px] ${
        isLast ? 'h-dvh' : 'h-[124dvh] sm:h-[128vh]'
      }`}
    >
      <div
        className="sticky top-0 h-dvh w-full overflow-visible pointer-events-none px-3.5 pr-5 pt-8 pb-[72px] [perspective:1100px] sm:[perspective:1600px] sm:p-5 sm:pt-8 sm:pr-[88px] sm:pb-5 md:p-7 md:pt-10 md:pr-[100px]"
      >
        <motion.section
          style={{
            scale: combinedScale,
            y: outY,
            rotateX: combinedRotateX,
            transformOrigin: '50% 0%',
            transformStyle: 'preserve-3d',
          }}
          className="relative h-full w-full pointer-events-auto will-change-transform"
        >
          {/* Visible stacked cardstock backing sheets (0px blur, solid matte paper depth) */}
          <div
            aria-hidden="true"
            style={{ transform: 'translate3d(8px, -8px, -22px)' }}
            className="sm:hidden absolute inset-0 bg-[#DFD9CE] border border-[#D4CEC2] pointer-events-none"
          />
          <div
            aria-hidden="true"
            style={{ transform: 'translate3d(4px, -4px, -11px)' }}
            className="sm:hidden absolute inset-0 bg-[#EAE5DC] border border-[#DDD7CD] pointer-events-none"
          />
          <div
            aria-hidden="true"
            style={{ transform: 'translate3d(10px, -10px, -24px)' }}
            className="hidden sm:block absolute inset-0 bg-[#DFD9CE] border border-[#D4CEC2] pointer-events-none"
          />
          <div
            aria-hidden="true"
            style={{ transform: 'translate3d(5px, -5px, -12px)' }}
            className="hidden sm:block absolute inset-0 bg-[#EAE5DC] border border-[#DDD7CD] pointer-events-none"
          />

          {/* Filing tab sticking up on top edge so every slide reads as a physical folder */}
          <div
            aria-hidden="true"
            style={{ transform: 'translateZ(2px)' }}
            className="absolute -top-[22px] left-4 sm:left-6 px-3 sm:px-3.5 h-[22px] bg-[#FAF8F5] border border-b-0 border-[#E2DDD5] flex items-center gap-2 font-mono tabular-nums text-[10px] tracking-[0.12em] uppercase text-[#78716C]"
          >
            <span className="h-1.5 w-1.5 bg-[#1C1917]" />
            <span>Folio 0{index + 1}</span>
          </div>

          {/* Primary matte paper slide face */}
          <div className="relative h-full w-full flex flex-col bg-[#FAF8F5] border border-[#D8D2C8] overflow-hidden">
            {children}

            {/* Flat matte dimming scrim as next slide glides over */}
            {!isLast && (
              <motion.div
                aria-hidden="true"
                style={{ opacity: dimOpacity }}
                className="pointer-events-none absolute inset-0 bg-[#1C1917] z-30"
              />
            )}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
