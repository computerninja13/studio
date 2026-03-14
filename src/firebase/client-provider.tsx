
'use client';

import React, { useMemo, type ReactNode, useEffect } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const firebaseServices = useMemo(() => {
    return initializeFirebase();
  }, []); 

  useEffect(() => {
    // This effect runs once on the client after the component mounts.
    if ('serviceWorker' in navigator) {
      const handleLoad = async () => {
        try {
          // Aggressive Cleanup: Unregister ALL existing service workers to ensure a clean state.
          const registrations = await navigator.serviceWorker.getRegistrations();
          if (registrations.length) {
            console.log(`[App] Unregistering ${registrations.length} old service worker(s).`);
            for (const registration of registrations) {
              await registration.unregister();
            }
            console.log('[App] All old service workers unregistered.');
          }
          
          // Register the single, correct service worker.
          const serviceWorkerUrl = '/firebase-messaging-sw.js';
          console.log(`[App] Attempting to register new service worker: ${serviceWorkerUrl}`);
          
          const registration = await navigator.serviceWorker.register(serviceWorkerUrl, {
            scope: '/', // Use the root scope for full coverage
          });

          console.log('[App] New Service Worker registered successfully with scope:', registration.scope);

        } catch (err) {
          console.error('[App] Service Worker registration failed:', err);
        }
      };

      // We want to ensure the page is fully loaded before running this logic.
      if (document.readyState === 'complete') {
        handleLoad();
      } else {
        window.addEventListener('load', handleLoad);
        return () => window.removeEventListener('load', handleLoad);
      }
    }
  }, []);

  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
    >
      {children}
    </FirebaseProvider>
  );
}
