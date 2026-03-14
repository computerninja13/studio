// This file must be in the public folder.

// These listeners ensure that the new service worker takes control of the page
// as soon as it's activated, which is crucial for seeing changes immediately.
self.addEventListener('install', (event) => {
  console.log('[SW] Install event... skipping wait.');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Activate event... claiming clients.');
  event.waitUntil(self.clients.claim());
});

// Import the Firebase SDKs from the CDN using the correct paths for a service worker module.
// The '-sw' version for messaging is required for background handling.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js";
import { getMessaging, onBackgroundMessage } from "https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-sw.js";

// This config is copied from your web app's firebase/config.ts.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};


// Initialize the Firebase app in the service worker
try {
  const app = initializeApp(firebaseConfig);
  console.log("[SW] Firebase app initialized successfully.");

  const messaging = getMessaging(app);
  console.log("[SW] Firebase Messaging initialized.");

  // Set up the background message handler. This is what listens for push
  // notifications when your app is not in the foreground.
  onBackgroundMessage(messaging, (payload) => {
    console.log('[SW] Received background message: ', payload);

    const notificationTitle = payload.notification?.title || 'New Notification';
    const notificationOptions = {
      body: payload.notification?.body || '',
      icon: '/logo.svg'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch (error) {
    console.error("[SW] Error initializing Firebase app or messaging:", error);
}
