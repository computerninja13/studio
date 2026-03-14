// This file is intentionally left blank in the source,
// but the build process will create it with the correct content.
// This service worker uses modern ES Module imports from the Firebase CDN.

// IMPORTANT: This service worker must be registered with { type: 'module' }

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js';
import { getMessaging, onBackgroundMessage } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-sw.js';

// This event listener forces the new service worker to take control immediately.
self.addEventListener('install', (event) => {
  console.log('[SW] Service worker installing...');
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activating...');
  event.waitUntil(self.clients.claim());
});

// Your Firebase configuration object.
// IMPORTANT: Do not include other config values like measurementId here.
const firebaseConfig = {
  apiKey: 'AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8',
  authDomain: 'studio-2619566836-c0e28.firebaseapp.com',
  projectId: 'studio-2619566836-c0e28',
  storageBucket: 'studio-2619566836-c0e28.firebasestorage.app',
  messagingSenderId: '811014006876',
  appId: '1:811014006876:web:418af0123206d8e4fa1e99',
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
      icon: payload.notification.icon || '/logo.svg',
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch (error) {
  console.error('[SW] Error during Firebase initialization:', error);
}
