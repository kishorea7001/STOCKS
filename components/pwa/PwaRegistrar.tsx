'use client';

import { useEffect } from 'react';

/**
 * Registers the security-safe static-shell Service Worker (/sw.js)
 * in browsers that support it (HTTPS or localhost).
 * Kept in a client bundle so it passes the strict CSP nonce policy cleanly.
 */
export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') return;

    const register = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {
          // Non-fatal: app functions normally without SW
        });
    };

    if (document.readyState === 'complete') {
      register();
      return;
    }

    window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, []);

  return null;
}
