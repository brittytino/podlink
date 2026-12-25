'use client';

import { useEffect } from 'react';

/** Keeps the crisis page available offline and receives notifications. See public/sw.js. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);
  return null;
}
