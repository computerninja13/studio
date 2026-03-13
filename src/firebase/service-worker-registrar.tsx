
'use client';

import { useEffect } from 'react';

/**
 * This component's sole purpose is to register the Firebase service worker.
 * It runs on the client and ensures the service worker is installed.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      // We use a timestamp as a query parameter to ensure the browser
      // always fetches the latest version of the service worker script,
      // bypassing any aggressive caching.
      const scriptUrl = `/firebase-messaging-sw.js?v=${Date.now()}`;
      
      navigator.serviceWorker
        .register(scriptUrl)
        .then((registration) => {
          console.log(`[Registrar] Service Worker registered successfully with scope: ${registration.scope}`);
        })
        .catch((error) => {
          console.error('[Registrar] Service Worker registration failed:', error);
        });
    }
  }, []);

  // This component does not render anything.
  return null;
}
