'use client';

import React from 'react';

const PHOTO_STORAGE_KEY = 'talkstock-product-photos-v1';

function readPhotoMap(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PHOTO_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function getSavedProductPhoto(itemId: string, itemName: string): string | null {
  const map = readPhotoMap();
  return map[itemId] ?? map[`name:${itemName.trim().toLowerCase()}`] ?? null;
}

export function saveProductPhoto(itemId: string, itemName: string, dataUrl: string | null): void {
  if (typeof window === 'undefined') return;
  const map = readPhotoMap();
  const nameKey = `name:${itemName.trim().toLowerCase()}`;
  if (!dataUrl) {
    delete map[itemId];
    delete map[nameKey];
  } else {
    map[itemId] = dataUrl;
    map[nameKey] = dataUrl;
  }
  try {
    window.localStorage.setItem(PHOTO_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Downscales an uploaded image file to a compact JPEG data URL (max 480px)
 * so custom product photos stay fast and fit safely in localStorage.
 */
export function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width || maxSide, img.height || maxSide));
        const w = Math.max(1, Math.round((img.width || maxSide) * scale));
        const h = Math.max(1, Math.round((img.height || maxSide) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.fillStyle = '#FAF8F5';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Matte editorial vector mark + storage bin illustration for Mobile Login
 * (Zero gradients, zero blurry shadows — Warm Paper & Terracotta craft palette).
 */
export function StockroomLogoMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <polygon
        points="16,2 28,9 28,23 16,30 4,23 4,9"
        fill="#C84B31"
        stroke="#1C1917"
        strokeWidth="1.75"
      />
      <circle cx="16" cy="16" r="5" fill="#FAF8F5" stroke="#1C1917" strokeWidth="1.5" />
    </svg>
  );
}

export function StockroomCrateIllustration({ className = 'w-36 h-32' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 150" className={className} fill="none" aria-hidden="true">
      {/* Ground line */}
      <ellipse cx="90" cy="132" rx="64" ry="8" fill="#E2DDD5" />
      {/* Back items sticking out of storage bin */}
      <g transform="rotate(-12 62 54)">
        <rect x="48" y="20" width="16" height="62" rx="3" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" />
        <rect x="44" y="14" width="24" height="10" rx="2" fill="#EFECE6" stroke="#1C1917" strokeWidth="2" />
      </g>
      <g transform="rotate(8 92 48)">
        <rect x="85" y="14" width="14" height="66" rx="2" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" />
        <line x1="85" y1="28" x2="99" y2="28" stroke="#1C1917" strokeWidth="1.75" />
      </g>
      <g transform="rotate(22 122 54)">
        <rect x="114" y="20" width="16" height="58" rx="3" fill="#EFECE6" stroke="#1C1917" strokeWidth="2" />
        <circle cx="122" cy="20" r="9" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" />
        <circle cx="122" cy="20" r="3" fill="#1C1917" />
      </g>
      {/* Front matte terracotta parts bin */}
      <path
        d="M36 60 L144 60 L132 126 L48 126 Z"
        fill="#C84B31"
        stroke="#1C1917"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Bin front lip & label slot */}
      <path
        d="M32 60 L148 60 L144 72 L36 72 Z"
        fill="#FAF8F5"
        stroke="#1C1917"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect
        x="62"
        y="86"
        width="56"
        height="24"
        rx="4"
        fill="#FAF8F5"
        stroke="#1C1917"
        strokeWidth="1.8"
      />
      <line x1="72" y1="95" x2="108" y2="95" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
      <line x1="78" y1="102" x2="102" y2="102" stroke="#78716C" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Clean flat-editorial SVG artwork tailored to product name/category
 * so every 2-column mobile Stockroom card has a distinct physical object silhouette.
 */
export function ProductArtwork({
  name,
  category,
  customPhotoUrl,
  className = 'w-16 h-16',
}: {
  name: string;
  category: string;
  customPhotoUrl?: string | null;
  className?: string;
}) {
  if (customPhotoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={customPhotoUrl}
        alt={name}
        className="w-full h-full object-cover"
      />
    );
  }

  const hint = `${name} ${category}`.toLowerCase();

  // Packaging / rolls / foil / paper
  if (/roll|foil|sheet|wrap|paper|packaging|tape/.test(hint)) {
    return (
      <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
        <ellipse cx="40" cy="64" rx="22" ry="4" fill="#E2DDD5" />
        <rect x="24" y="18" width="32" height="44" rx="4" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" />
        <ellipse cx="40" cy="18" rx="16" ry="5" fill="#EFECE6" stroke="#1C1917" strokeWidth="2" />
        <ellipse cx="40" cy="18" rx="6" ry="2" fill="#C84B31" stroke="#1C1917" strokeWidth="1.5" />
        <path d="M24 38 H56" stroke="#C84B31" strokeWidth="2" />
        <line x1="30" y1="47" x2="50" y2="47" stroke="#78716C" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    );
  }

  // Dairy / milk / curd
  if (/milk|dairy|doodh|curd|paneer|paalu/.test(hint)) {
    return (
      <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
        <ellipse cx="40" cy="66" rx="18" ry="4" fill="#E2DDD5" />
        <path d="M28 28 L40 16 L52 28 V63 H28 Z" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" strokeLinejoin="round" />
        <rect x="33" y="13" width="14" height="5" rx="1.5" fill="#C84B31" stroke="#1C1917" strokeWidth="1.75" />
        <rect x="28" y="38" width="24" height="14" fill="#EFECE6" stroke="#1C1917" strokeWidth="1.5" />
        <circle cx="40" cy="45" r="3.5" fill="#C84B31" />
      </svg>
    );
  }

  // Oils / ghee / bottles
  if (/oil|ghee|tel|bottle|liquid/.test(hint)) {
    return (
      <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
        <ellipse cx="40" cy="66" rx="18" ry="4" fill="#E2DDD5" />
        <rect x="35" y="14" width="10" height="7" rx="1.5" fill="#C84B31" stroke="#1C1917" strokeWidth="1.75" />
        <path d="M35 21 L27 32 V63 H53 V32 L45 21 Z" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" strokeLinejoin="round" />
        <rect x="30" y="38" width="20" height="16" rx="2" fill="#EFECE6" stroke="#1C1917" strokeWidth="1.5" />
        <circle cx="40" cy="46" r="4" fill="#E4B15B" stroke="#1C1917" strokeWidth="1.5" />
      </svg>
    );
  }

  // Tea / coffee / beverages
  if (/tea|coffee|chai|beverage|drink|juice/.test(hint)) {
    return (
      <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
        <ellipse cx="40" cy="66" rx="20" ry="4" fill="#E2DDD5" />
        <rect x="25" y="22" width="30" height="41" rx="3" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" />
        <rect x="28" y="16" width="24" height="6" rx="1.5" fill="#1C1917" />
        <rect x="30" y="33" width="20" height="18" rx="2" fill="#EFECE6" stroke="#1C1917" strokeWidth="1.5" />
        <path d="M40 37 C37 40 37 44 40 46 C43 44 43 40 40 37 Z" fill="#C84B31" />
      </svg>
    );
  }

  // Personal care / soap / detergent
  if (/soap|care|detergent|wash|shampoo|sabun|clean/.test(hint)) {
    return (
      <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
        <ellipse cx="40" cy="65" rx="22" ry="4" fill="#E2DDD5" />
        <rect x="18" y="30" width="44" height="28" rx="8" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" />
        <rect x="24" y="36" width="32" height="16" rx="4" fill="#EFECE6" stroke="#1C1917" strokeWidth="1.5" />
        <circle cx="30" cy="22" r="4" fill="#FAF8F5" stroke="#1C1917" strokeWidth="1.5" />
        <circle cx="42" cy="18" r="3" fill="#C84B31" stroke="#1C1917" strokeWidth="1.5" />
      </svg>
    );
  }

  // Bakery / biscuits / bread / snacks
  if (/biscuit|bakery|bread|cookie|snack|cake/.test(hint)) {
    return (
      <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
        <ellipse cx="40" cy="65" rx="22" ry="4" fill="#E2DDD5" />
        <circle cx="35" cy="44" r="15" fill="#EFECE6" stroke="#1C1917" strokeWidth="2" />
        <circle cx="47" cy="40" r="15" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" />
        <circle cx="43" cy="36" r="1.5" fill="#1C1917" />
        <circle cx="51" cy="36" r="1.5" fill="#1C1917" />
        <circle cx="47" cy="42" r="1.5" fill="#C84B31" />
        <circle cx="43" cy="45" r="1.5" fill="#1C1917" />
        <circle cx="51" cy="45" r="1.5" fill="#1C1917" />
      </svg>
    );
  }

  // Hardware / fasteners / tools
  if (/bolt|nut|screw|hammer|hinge|tape|tool|fastener/.test(hint)) {
    return (
      <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
        <ellipse cx="40" cy="65" rx="20" ry="4" fill="#E2DDD5" />
        <polygon points="30,22 46,22 52,32 46,42 30,42 24,32" fill="#EFECE6" stroke="#1C1917" strokeWidth="2" />
        <rect x="33" y="42" width="12" height="20" rx="2" fill="#FAF8F5" stroke="#1C1917" strokeWidth="2" />
        <line x1="33" y1="48" x2="45" y2="48" stroke="#1C1917" strokeWidth="1.5" />
        <line x1="33" y1="54" x2="45" y2="54" stroke="#1C1917" strokeWidth="1.5" />
      </svg>
    );
  }

  // Default: Grains / Pulses / Sugar / Spices sack
  return (
    <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
      <ellipse cx="40" cy="66" rx="20" ry="4" fill="#E2DDD5" />
      <path
        d="M32 22 L28 16 H52 L48 22 C56 28 58 46 54 61 H26 C22 46 24 28 32 22 Z"
        fill="#FAF8F5"
        stroke="#1C1917"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <line x1="30" y1="24" x2="50" y2="24" stroke="#C84B31" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="31" y="34" width="18" height="15" rx="2" fill="#EFECE6" stroke="#1C1917" strokeWidth="1.5" />
      <circle cx="40" cy="41.5" r="3" fill="#C84B31" />
    </svg>
  );
}
