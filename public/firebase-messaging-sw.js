
// This service worker script is for handling Firebase Cloud Messaging push notifications.

// Use the compat libraries for service workers, which are more stable in this environment.
importScripts("https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js");

console.log("[SW] Service Worker script evaluating...");

// Your web app's Firebase configuration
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
    console.log("[SW] Initializing Firebase...");
    firebase.initializeApp(firebaseConfig);
    console.log("[SW] Firebase app initialized successfully.");

    const messaging = firebase.messaging();
    console.log("[SW] Firebase Messaging instance retrieved.");

    // This handler is required for the service worker to be recognized by the browser
    // as a destination for push notifications, especially when the app is in the background.
    messaging.onBackgroundMessage((payload) => {
        console.log('[SW] Received background message: ', payload);

        const notificationTitle = payload.notification.title;
        const notificationOptions = {
            body: payload.notification.body,
            icon: payload.notification.icon || '/logo.svg',
        };

        self.registration.showNotification(notificationTitle, notificationOptions);
    });
    console.log("[SW] Background message handler set.");

} catch(error) {
    console.error("[SW ERROR]", error);
}

self.addEventListener('install', (event) => {
  console.log('[SW] "install" event fired.');
  // Force the waiting service worker to become the active service worker.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log('[SW] "activate" event fired.');
  // Take control of all clients as soon as the service worker is activated.
  event.waitUntil(self.clients.claim());
});

// The fetch handler is required for the browser to consider this a "complete" service worker.
// It can be empty if you don't need to intercept network requests for offline functionality.
self.addEventListener('fetch', (event) => {
  // This empty fetch handler is necessary for the service worker to be detected.
});
