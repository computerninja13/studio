// NOTE: This file must be in the /public directory.

// Import the Firebase SDKs from the local /vendor/ directory.
import { initializeApp } from '/vendor/firebase/firebase-app.js';
import { getMessaging, onBackgroundMessage } from '/vendor/firebase/firebase-messaging-sw.js';

// --- IMPORTANT ---
// This configuration is temporarily hardcoded for diagnostic purposes.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};
// -----------------

self.addEventListener('install', (event) => {
  console.log('[SW] Service worker installing from /public...');
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activating from /public...');
  event.waitUntil(self.clients.claim());
});

let firebaseApp;
try {
    firebaseApp = initializeApp(firebaseConfig);
    console.log('[SW] Firebase App initialized successfully in /public/firebase-messaging-sw.js.');
} catch (e) {
    console.error('[SW] Error initializing Firebase App in static SW:', e);
}

if (firebaseApp) {
    try {
        const messaging = getMessaging(firebaseApp);
        console.log('[SW] Firebase Messaging initialized in static SW.');
    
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
        console.error('[SW] Error initializing Firebase Messaging in static SW:', e);
    }
} else {
    console.log('[SW] Firebase App not available in static SW. Background messaging will not work.');
}
