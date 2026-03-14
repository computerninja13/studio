
'use client';

import React, { useMemo, type ReactNode, useEffect } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase';
import { firebaseConfig } from '@/firebase/config';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const firebaseServices = useMemo(() => {
    return initializeFirebase();
  }, []); 

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      
      const swCode = `
        self.addEventListener('install', (event) => {
          console.log('[SW] Service worker installing...');
          self.skipWaiting();
        });

        self.addEventListener('activate', (event) => {
          console.log('[SW] Service worker activating...');
          event.waitUntil(self.clients.claim());
        });

        try {
          importScripts(
            'https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js',
            'https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js'
          );

          const firebaseConfig = ${JSON.stringify(firebaseConfig)};

          self.firebase.initializeApp(firebaseConfig);
          const messaging = self.firebase.messaging();
          
          console.log('[SW] Firebase SDKs loaded and app initialized.');

          messaging.onBackgroundMessage((payload) => {
            console.log('[SW] Received background message ', payload);
            const notificationTitle = payload.notification.title;
            const notificationOptions = {
              body: payload.notification.body,
              icon: '/logo.svg'
            };
            self.registration.showNotification(notificationTitle, notificationOptions);
          });

        } catch (error) {
          console.error('[SW] Error importing or initializing Firebase scripts:', error);
        }
      `;

      const blob = new Blob([swCode], { type: 'application/javascript' });
      const swUrl = URL.createObjectURL(blob);

      navigator.serviceWorker.register(swUrl)
        .then(registration => {
          console.log('[App] In-memory Service Worker registered successfully with scope: ', registration.scope);
          registration.update();
        })
        .catch(err => {
          console.error('[App] In-memory Service Worker registration failed: ', err);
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
