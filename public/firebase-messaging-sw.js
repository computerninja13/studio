// public/firebase-messaging-sw.js

// Using modern ESM imports for the local files
import { initializeApp } from './vendor/firebase/firebase-app.js';
import { getMessaging, onBackgroundMessage } from './vendor/firebase/firebase-messaging-sw.js';

// Force the waiting service worker to become the active service worker.
self.addEventListener('install', (event) => {
  console.log('[SW] Service worker installing...');
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activating...');
  event.waitUntil(self.clients.claim());
});

const firebaseConfig = {
    apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    authDomain: "studio-2619566836-c0e28.firebaseapp.com",
    projectId: "studio-2619566836-c0e28",
    storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
    messagingSenderId: "811014006876",
    appId: "1:811014006876:web:418af0123206d8e4fa1e99"
};

try {
    const app = initializeApp(firebaseConfig);
    console.log('[SW] Firebase app initialized successfully.');

    const messaging = getMessaging(app);
    console.log('[SW] Firebase Messaging initialized.');

    onBackgroundMessage(messaging, (payload) => {
      console.log('[SW] Received background message ', payload);
      const notificationTitle = payload.notification.title;
      const notificationOptions = {
        body: payload.notification.body,
        icon: '/logo.svg'
      };
      self.registration.showNotification(notificationTitle, notificationOptions);
    });
} catch (error) {
    console.error('[SW] Error initializing Firebase or setting up background message handler:', error);
}
