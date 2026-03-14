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
    // This effect runs once on the client after the component mounts.
    // It's a more aggressive approach to ensure only one service worker is active.
    if ('serviceWorker' in navigator) {
      // Use the standard 'load' event to register the service worker
      // after the page has finished loading.
      window.addEventListener('load', () => {
        // First, unregister any existing service workers to ensure a clean slate.
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          if (registrations.length) {
            console.log(`Found ${registrations.length} existing service worker(s). Unregistering all...`);
            const unregisterPromises = registrations.map(registration => registration.unregister());
            
            Promise.all(unregisterPromises).then(() => {
              console.log('All old service workers unregistered. Now registering the new one...');
              // After unregistering, register the single correct service worker.
              navigator.serviceWorker
                .register('/firebase-messaging-sw.js')
                .then((registration) => {
                  console.log('New service worker registered successfully:', registration.scope);
                })
                .catch((error) => {
                  console.error('New service worker registration failed after cleanup:', error);
                });
            }).catch(err => {
              console.error('Failed to unregister old service workers:', err);
            });

          } else {
            console.log('No existing service workers found. Registering new worker...');
            // If no workers exist, just register the new one.
            navigator.serviceWorker
              .register('/firebase-messaging-sw.js')
              .then((registration) => {
                console.log('Service worker registered successfully:', registration.scope);
              })
              .catch((error) => {
                console.error('Service worker registration failed:', error);
              });
          }
        });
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
