// This service worker uses modern ES Module imports with full CDN URLs.
// This is the most compatible and secure method.

// IMPORTANT: The version in the URL must match the Firebase version in your package.json
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js';
import { getMessaging, onBackgroundMessage } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging.js';

console.log('[SW] Service worker script evaluating...');

// This is the config from your application's firebase/config.ts file.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "messagingSenderId": "811014006876"
};

try {
  const app = initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');

  const messaging = getMessaging(app);
  console.log('[SW] Firebase Messaging initialized.');
  
  // Background message handler. This is where you would handle push notifications
  // when the app is not in the foreground.
  onBackgroundMessage(messaging, (payload) => {
    console.log('[SW] Received background message ', payload);
    
    const notificationTitle = payload.notification?.title || 'New Message';
    const notificationOptions = {
      body: payload.notification?.body || 'You have a new message.',
      icon: payload.notification?.icon || '/logo.svg'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });

} catch (e) {
  console.error('[SW] CRITICAL: Error during Firebase initialization.', e);
}

// These listeners help manage the service worker lifecycle.
self.addEventListener('install', (event) => {
  console.log('[SW] Service worker installing...');
  // Force the waiting service worker to become the active service worker.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activating...');
  // Take control of all clients as soon as the SW is activated.
  event.waitUntil(self.clients.claim());
});
