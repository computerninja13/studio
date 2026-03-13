// DO NOT USE importScripts() here. This is an ES Module.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js";
import { getMessaging, onBackgroundMessage } from "https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-sw.js";

// NOTE: This file will show a "Failed to load module" error in the dev environment
// because it's not being served by a standard web server. It will work correctly
// when deployed to Firebase Hosting.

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
const app = initializeApp(firebaseConfig);
console.log("[SW] Firebase app initialized successfully.");

const messaging = getMessaging(app);
console.log("[SW] Firebase Messaging initialized.");

// Handle background messages
onBackgroundMessage(messaging, (payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  if (!payload.notification) {
    console.log("[SW] No notification payload, skipping display.");
    return;
  }

  const notificationTitle = payload.notification.title || "New Message";
  const notificationOptions = {
    body: payload.notification.body || "",
    icon: payload.notification.icon || '/logo.svg',
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// This is a standard service worker lifecycle event.
// It ensures that the new service worker takes control of the page as soon as it's activated.
self.addEventListener('install', (event) => {
  console.log('[SW] Service worker installed.');
  // Force the waiting service worker to become the active service worker.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activated.');
  // Take control of all clients as soon as the service worker is activated.
  event.waitUntil(self.clients.claim());
});
