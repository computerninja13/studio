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
    const registerServiceWorker = async () => {
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          // Register the service worker as an ES Module.
          // 'updateViaCache: 'none'' tells the browser to always check the network for a new version.
          const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
            type: 'module',
            updateViaCache: 'none', // Aggressively check for new worker versions.
          });
          console.log('[App] Service Worker registered successfully with scope: ', registration.scope);
        } catch (error) {
          // Log the error but don't crash the app. The site should function without push notifications.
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
