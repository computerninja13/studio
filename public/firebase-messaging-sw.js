// This file must be in the public folder.

// The version of the Firebase SDKs must match the version in package.json.
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js");

console.log("[SW] Service Worker script evaluating...");

self.addEventListener('install', (event) => {
  console.log('[SW] "install" event fired.');
  // Force the waiting service worker to become the active service worker.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[SW] "activate" event fired.');
  // Take control of all clients as soon as the service worker is activated.
  event.waitUntil(self.clients.claim());
});

// Initialize the Firebase app in the service worker.
// The configuration is pulled from the browser's IndexedDB by the SDK,
// so we only need to provide it here as a fallback.
const firebaseConfig = {
  apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  authDomain: "studio-2619566836-c0e28.firebaseapp.com",
  projectId: "studio-2619566836-c0e28",
  storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
  messagingSenderId: "811014006876",
  appId: "1:811014006876:web:418af0123206d8e4fa1e99"
};

try {
  const app = firebase.initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');

  const messaging = firebase.messaging(app);
  console.log('[SW] Firebase Messaging initialized successfully.');

  // Handle background messages. This is required for the service worker to be
  // considered a valid push handler by the browser.
  messaging.onBackgroundMessage((payload) => {
    console.log('[SW] Received background message ', payload);

    if (payload.notification) {
        const notificationTitle = payload.notification.title || 'New Message';
        const notificationOptions = {
          body: payload.notification.body || '',
          icon: payload.notification.icon || '/logo.svg'
        };
        self.registration.showNotification(notificationTitle, notificationOptions);
    }
  });

} catch (error) {
  console.error('[SW ERROR] An error occurred during Firebase initialization:', error);
}
