// This file MUST have this exact name and be in the public directory.

// This is the correct, modern way to import Firebase in a service worker.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js';
import { getMessaging, onBackgroundMessage } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-sw.js';

console.log('[SW] Service worker script loaded.');

// These listeners are crucial for taking over from stale service workers.
self.addEventListener('install', (event) => {
  console.log('[SW] Service worker installing...');
  // Force the waiting service worker to become the active service worker.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activating...');
  // Take control of all open pages at once.
  event.waitUntil(self.clients.claim());
});

// This configuration is needed for the service worker to connect to Firebase.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};


try {
  const app = initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');
  
  const messaging = getMessaging(app);
  console.log('[SW] Firebase Messaging initialized.');

  onBackgroundMessage(messaging, (payload) => {
    console.log('[SW] Received background message: ', payload);

    const notificationTitle = payload.notification.title || 'New Message';
    const notificationOptions = {
      body: payload.notification.body || 'You have a new message.',
      icon: '/logo.svg'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch (error) {
    console.error('[SW] Error initializing Firebase:', error);
}
