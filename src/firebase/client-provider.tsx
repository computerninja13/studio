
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
    const registerServiceWorker = async () => {
      if ('serviceWorker' in navigator) {
        try {
          const serviceWorkerUrl = '/firebase-messaging-sw.js';
          console.log(`[App] Attempting to register service worker from: ${serviceWorkerUrl}`);

          // Unregister any old service workers to ensure a clean state from previous attempts.
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (const registration of registrations) {
            await registration.unregister();
            console.log('[App] Unregistered old service worker:', registration.scope);
          }
          
          // Register the new service worker directly from the public folder.
          const registration = await navigator.serviceWorker.register(serviceWorkerUrl, {
            scope: '/', // The scope must match the location of the SW file.
            type: 'module',
          });
          
          console.log('[App] Service Worker registered successfully with scope:', registration.scope);

        } catch (err) {
          console.error('[App] Service Worker registration failed:', err);
        }
      }
    };

    registerServiceWorker();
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
