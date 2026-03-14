
import { NextResponse } from 'next/server';
import { firebaseConfig } from '@/firebase/config';

// This API route serves the service worker file dynamically.
export async function GET() {

  const serviceWorkerScript = `
    // This script is served from /api/firebase-messaging-sw
    // It imports the vendored firebase scripts.
    import { initializeApp } from '/vendor/firebase/firebase-app.js';
    import { getMessaging, onBackgroundMessage } from '/vendor/firebase/firebase-messaging-sw.js';

    self.addEventListener('install', (event) => {
      console.log('[SW] Service worker installing from API route...');
      event.waitUntil(self.skipWaiting());
    });

    self.addEventListener('activate', (event) => {
      console.log('[SW] Service worker activating from API route...');
      event.waitUntil(self.clients.claim());
    });
    
    let firebaseApp;
    try {
        firebaseApp = initializeApp(${JSON.stringify(firebaseConfig)});
        console.log('[SW] Firebase App initialized successfully.');
    } catch (e) {
        console.error('[SW] Error initializing Firebase App:', e);
    }
    
    if (firebaseApp) {
        try {
            const messaging = getMessaging(firebaseApp);
            console.log('[SW] Firebase Messaging initialized.');
        
            onBackgroundMessage(messaging, (payload) => {
              console.log('[SW] Received background message: ', payload);
        
              const notificationTitle = payload.notification?.title || 'New Message';
              const notificationOptions = {
                body: payload.notification?.body || '',
                icon: payload.notification?.icon || '/logo.svg',
              };
        
              self.registration.showNotification(notificationTitle, notificationOptions);
            });
        } catch (e) {
            console.error('[SW] Error initializing Firebase Messaging:', e);
        }
    } else {
        console.log('[SW] Firebase App not available. Background messaging will not work.');
    }
  `;

  return new NextResponse(serviceWorkerScript, {
    headers: {
      'Content-Type': 'application/javascript',
      'Service-Worker-Allowed': '/',
    },
  });
}
