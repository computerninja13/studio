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
    // The service worker registration is currently disabled to prevent a site-wide issue.
    // if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    //   navigator.serviceWorker
    //     .register('/firebase-messaging-sw.js', { type: 'module' })
    //     .then((registration) => {
    //       console.log('[App] Service Worker registered successfully with scope: ', registration.scope);
    //       registration.update();
    //     })
    //     .catch((error) => {
    //       console.error('[App] Service Worker registration failed: ', error);
    //     });
    // }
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
