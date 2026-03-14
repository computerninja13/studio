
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
            // Check if a service worker is already active and controlling the page.
            if (navigator.serviceWorker.controller) {
                console.log('[App] Service Worker already in control. No action needed.');
                return;
            }

            try {
                const serviceWorkerUrl = '/firebase-messaging-sw.js';
                console.log(`[App] No active service worker found. Attempting to register: ${serviceWorkerUrl}`);

                const registration = await navigator.serviceWorker.register(serviceWorkerUrl, {
                    scope: '/',
                });

                console.log('[App] Service Worker registered successfully with scope:', registration.scope);

            } catch (err) {
                console.error('[App] Service Worker registration failed:', err);
            }
        }
    };

    if (document.readyState === 'complete') {
        registerServiceWorker();
    } else {
        window.addEventListener('load', registerServiceWorker);
        return () => window.removeEventListener('load', registerServiceWorker);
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
