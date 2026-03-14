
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
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          // First, unregister any existing service workers
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (const registration of registrations) {
            await registration.unregister();
            console.log('[App] Unregistered old service worker:', registration.scope);
          }

          const serviceWorkerUrl = '/api/firebase-messaging-sw';
          console.log(`[App] Attempting to fetch service worker from: ${serviceWorkerUrl}`);

          // Fetch the script to resolve any redirects, as suggested
          const response = await fetch(serviceWorkerUrl);
          const finalUrl = response.url;
          console.log(`[App] Resolved service worker URL after redirects: ${finalUrl}`);
          
          if (!response.ok) {
            throw new Error(`Failed to fetch service worker script: ${response.status} ${response.statusText}`);
          }

          // Register the service worker using the final, redirected URL
          const registration = await navigator.serviceWorker.register(finalUrl, { scope: '/', type: 'module' });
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
