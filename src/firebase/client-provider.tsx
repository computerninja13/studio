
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
    if ('serviceWorker' in navigator) {
      // Register the service worker, specifying it is an ES module.
      // This is required for the `import` statements in the SW to work.
      navigator.serviceWorker
        .register('/firebase-messaging-sw.js', { type: 'module', updateViaCache: 'none' })
        .then((registration) => {
          console.log('[App] Service Worker registered successfully with scope: ', registration.scope);
        })
        .catch((err) => {
          console.error('[App] Service Worker registration failed: ', err);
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
