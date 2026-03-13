// Use ES module imports instead of importScripts.
import { initializeApp } from 'firebase/app';
import { getMessaging, onBackgroundMessage } from 'firebase/messaging/sw';
import { firebaseConfig } from '../src/firebase/config';

// Initialize the Firebase app in the service worker with the shared config
try {
  const firebaseApp = initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');

  const messaging = getMessaging(firebaseApp);
  console.log('[SW] Firebase Messaging initialized.');

  // Handler for background messages.
  onBackgroundMessage(messaging, (payload) => {
    console.log('[SW] Received background message: ', payload);

    if (payload.notification) {
      const notificationTitle = payload.notification.title || 'New Message';
      const notificationOptions = {
        body: payload.notification.body || 'You have a new message.',
        icon: payload.notification.icon || '/logo.svg'
      };

      self.registration.showNotification(notificationTitle, notificationOptions);
    }
  });

} catch (error) {
  console.error('[SW ERROR] Error during Firebase initialization in Service Worker:', error);
}

// Basic fetch listener to ensure the service worker is recognized as "fetch-handling"
// This is important for some browser PWA criteria.
self.addEventListener('fetch', (event) => {
  // This is a no-op fetch handler.
  // It's here to ensure the service worker can be installed and take control.
});

// Force the waiting service worker to become the active service worker.
self.addEventListener('install', (event) => {
  console.log('[SW] Service worker installed.');
  event.waitUntil(self.skipWaiting());
});

// Take control of the page as soon as the service worker activates.
self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activated.');
  event.waitUntil(self.clients.claim());
});
