import React from 'react';

export function PixelBrandMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="3" height="3" fill="#ff6b1a" />
      <rect x="6" y="2" width="3" height="3" fill="#ffffff" />
      <rect x="10" y="2" width="3" height="3" fill="#ff6b1a" />
      <rect x="2" y="6" width="3" height="3" fill="#ffffff" />
      <rect x="6" y="6" width="3" height="3" fill="#ff6b1a" />
      <rect x="2" y="10" width="3" height="3" fill="#ff6b1a" />
      <rect x="10" y="10" width="3" height="3" fill="#ffffff" />
    </svg>
  );
}

export function PixelCheckIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="12" y="3" width="2" height="2" fill="#ff6b1a" />
      <rect x="10" y="5" width="2" height="2" fill="#ff6b1a" />
      <rect x="8" y="7" width="2" height="2" fill="#ff6b1a" />
      <rect x="6" y="9" width="2" height="2" fill="#ff6b1a" />
      <rect x="4" y="7" width="2" height="2" fill="#ff6b1a" />
      <rect x="2" y="5" width="2" height="2" fill="#ff6b1a" />
    </svg>
  );
}

export function PixelQuoteIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 20" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="6" height="6" fill="#ff6b1a" />
      <rect x="2" y="8" width="3" height="6" fill="#ff6b1a" />
      <rect x="14" y="2" width="6" height="6" fill="#ff6b1a" />
      <rect x="14" y="8" width="3" height="6" fill="#ff6b1a" />
    </svg>
  );
}

export function PixelFeatureIcon({
  kind,
  className = 'w-6 h-6',
}: {
  kind: 'mic' | 'translate' | 'spark' | 'bolt' | 'team' | 'shield' | 'box' | 'megaphone' | 'users';
  className?: string;
}) {
  switch (kind) {
    case 'mic':
      return (
        <svg viewBox="0 0 16 16" fill="#ff6b1a" className={className} aria-hidden="true">
          <rect x="6" y="2" width="4" height="6" />
          <rect x="4" y="6" width="2" height="4" />
          <rect x="10" y="6" width="2" height="4" />
          <rect x="6" y="10" width="4" height="2" />
          <rect x="7" y="12" width="2" height="2" />
          <rect x="5" y="14" width="6" height="1.5" />
        </svg>
      );
    case 'translate':
      return (
        <svg viewBox="0 0 16 16" fill="#ff6b1a" className={className} aria-hidden="true">
          <rect x="2" y="2" width="6" height="2" />
          <rect x="4" y="4" width="2" height="6" />
          <rect x="2" y="8" width="6" height="2" />
          <rect x="9" y="6" width="5" height="2" />
          <rect x="9" y="8" width="2" height="6" />
          <rect x="12" y="8" width="2" height="6" />
          <rect x="10" y="10" width="3" height="2" />
        </svg>
      );
    case 'spark':
      return (
        <svg viewBox="0 0 16 16" fill="#ff6b1a" className={className} aria-hidden="true">
          <rect x="2" y="2" width="12" height="2" />
          <rect x="2" y="4" width="2" height="8" />
          <rect x="12" y="4" width="2" height="8" />
          <rect x="2" y="12" width="12" height="2" />
          <rect x="6" y="6" width="4" height="4" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 16 16" fill="#ff6b1a" className={className} aria-hidden="true">
          <rect x="7" y="1" width="4" height="2" />
          <rect x="5" y="3" width="4" height="2" />
          <rect x="3" y="5" width="8" height="2" />
          <rect x="6" y="7" width="5" height="2" />
          <rect x="5" y="9" width="4" height="2" />
          <rect x="4" y="11" width="3" height="3" />
        </svg>
      );
    case 'team':
    case 'users':
      return (
        <svg viewBox="0 0 20 16" fill="#ff6b1a" className={className} aria-hidden="true">
          <rect x="4" y="2" width="4" height="4" />
          <rect x="2" y="8" width="8" height="5" />
          <rect x="12" y="3" width="4" height="4" />
          <rect x="11" y="9" width="7" height="4" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 16 16" fill="#ff6b1a" className={className} aria-hidden="true">
          <rect x="3" y="2" width="10" height="2" />
          <rect x="2" y="4" width="12" height="5" />
          <rect x="4" y="9" width="8" height="3" />
          <rect x="6" y="12" width="4" height="2" />
        </svg>
      );
    case 'box':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 7H20V19H4V7Z" stroke="#ff6b1a" strokeWidth="2.5" />
          <path d="M2 4H22V8H2V4Z" fill="#ff6b1a" />
          <rect x="9" y="11" width="6" height="2.5" fill="#ff6b1a" />
        </svg>
      );
    case 'megaphone':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 10H9L17 5V19L9 14H4V10Z" stroke="#ff6b1a" strokeWidth="2.5" />
          <rect x="6" y="14" width="3" height="5" fill="#ff6b1a" />
          <rect x="19" y="10" width="3" height="4" fill="#ff6b1a" />
        </svg>
      );
  }
}
