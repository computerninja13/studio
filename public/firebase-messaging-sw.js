// Using local vendor scripts
import { initializeApp } from './vendor/firebase/firebase-app.js';
import { getMessaging, onBackgroundMessage } from './vendor/firebase/firebase-messaging-sw.js';

// **IMPORTANT**: This configuration must match your app's configuration
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};

// These console.logs are critical for debugging in the browser dev tools
self.addEventListener('install', (event) => {
  console.log('[SW] Service worker installing...');
  // Force the waiting service worker to become the active service worker.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activating...');
  // Take control of all open pages as soon as the service worker activates.
  event.waitUntil(self.clients.claim());
});


try {
  if (self.clients) {
    console.log('[SW] Clients object is available.');
  } else {
    console.log('[SW] Clients object is NOT available.');
  }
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
  console.error('[SW] Error initializing Firebase', error);
}
