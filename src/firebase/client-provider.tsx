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
    // This effect runs on the client to register the Firebase messaging service worker.
    // It is wrapped in a try/catch to prevent a failed registration from crashing the app.
    const registerServiceWorker = async () => {
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          // Register the service worker as an ES Module.
          const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
            type: 'module',
          });
          console.log('[App] Service Worker registered successfully with scope: ', registration.scope);
        } catch (error) {
          console.error('[App] Service Worker registration failed: ', error);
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
