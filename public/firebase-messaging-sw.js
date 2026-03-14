// This file is intentionally left blank. 
// It is a placeholder for the Firebase messaging service worker.
// The service worker is initialized in the Firebase client provider.
//
// DO NOT DELETE
//

import { initializeApp } from 'firebase/app';
import { getMessaging, onBackgroundMessage } from 'firebase/messaging/sw';

// IMPORTANT: The firebaseConfig must be defined here, it cannot be imported.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};

// --- Service Worker Lifecycle Events ---

// The install event is fired when the service worker is first installed.
self.addEventListener('install', (event) => {
  console.log('[SW] Install event');
  // This forces the waiting service worker to become the active service worker.
  event.waitUntil(self.skipWaiting());
});

// The activate event is fired when the service worker is activated.
self.addEventListener('activate', (event) => {
  console.log('[SW] Activate event');
  // This ensures that the service worker takes control of the page as soon as it's activated.
  event.waitUntil(self.clients.claim());
});


// --- Firebase Push Notification Handling ---

try {
  const app = initializeApp(firebaseConfig);
  const messaging = getMessaging(app);

  onBackgroundMessage(messaging, (payload) => {
    console.log('[SW] Received background message ', payload);

    const notificationTitle = payload.notification?.title || 'New Notification';
    const notificationOptions = {
      body: payload.notification?.body || '',
      icon: payload.notification?.icon || '/logo.svg',
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch (error) {
    console.error("[SW] Firebase initialization failed:", error);
}
