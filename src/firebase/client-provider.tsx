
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
      // We want to ensure the page is fully loaded before registering.
      const handleLoad = async () => {
        try {
          // Unregister any existing service workers to ensure a clean state.
          // This is a one-time operation that helps clear out old/stuck workers.
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (const registration of registrations) {
            // Check if the script URL is one of the ones we want to remove.
            if (registration.active?.scriptURL.includes('firebase-messaging-sw.js')) {
                 console.log('[App] Unregistering old service worker:', registration);
                 await registration.unregister();
            }
          }
          
          const serviceWorkerUrl = '/firebase-messaging-sw.js';
          console.log(`[App] Attempting to register service worker: ${serviceWorkerUrl}`);
          
          const registration = await navigator.serviceWorker.register(serviceWorkerUrl, {
            scope: '/', // Use the root scope
          });

          console.log('[App] Service Worker registered successfully with scope:', registration.scope);

        } catch (err) {
          console.error('[App] Service Worker registration failed:', err);
        }
      };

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
