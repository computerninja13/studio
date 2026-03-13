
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
    // The service worker MUST be registered as a module to use ES imports.
    // The NODE_ENV check has been removed to ensure this runs in all environments
    // for consistent behavior and debugging.
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/firebase-messaging-sw.js', { type: 'module' })
        .then((registration) => {
          console.log('[App] Service Worker registered successfully with scope: ', registration.scope);
          // Force the service worker to update to the latest version on each load.
          registration.update();
        })
        .catch((error) => {
          console.error('[App] Service Worker registration failed: ', error);
        });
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
