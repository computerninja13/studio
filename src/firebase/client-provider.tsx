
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
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      // Unregister any existing service workers to ensure a clean state
      navigator.serviceWorker.getRegistrations().then(function(registrations) {
        for(let registration of registrations) {
          registration.unregister();
          console.log('[App] Unregistered old service worker:', registration);
        }
      });
      
      // Register the new service worker from our API route
      navigator.serviceWorker.register('/firebase-push-sw.js', { scope: '/', type: 'module' })
        .then((registration) => {
            console.log('[App] Service Worker registered successfully from /firebase-push-sw.js with scope: ', registration.scope);
        }).catch((err) => {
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
