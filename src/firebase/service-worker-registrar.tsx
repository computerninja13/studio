
'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/firebase-messaging-sw.js')
        .then((registration) => {
          console.log('[Registrar] Service Worker registered with scope:', registration.scope);
        })
        .catch((error) => {
          console.error('[Registrar] Service Worker registration failed:', error);
        });
    } else {
        console.log('[Registrar] Service workers are not supported in this browser.');
    }
  }, []);

  return null; // This component does not render anything.
}
