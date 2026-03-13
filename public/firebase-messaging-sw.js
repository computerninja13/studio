
// V3: Barebones with clear logging and correct compat imports.

console.log('[SW V3] Service Worker script evaluating...');

self.addEventListener('install', (event) => {
  console.log('[SW V3] "install" event fired.');
  // Force the waiting service worker to become the active service worker.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[SW V3] "activate" event fired.');
  // Tell the active service worker to take control of the page immediately.
  event.waitUntil(self.clients.claim());
});

try {
  // Use compat libraries which are designed for the service worker environment.
  importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js");
  console.log('[SW V3] Firebase compat scripts imported successfully.');

  const firebaseConfig = {
    "projectId": "studio-2619566836-c0e28",
    "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
    "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
    "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
    "measurementId": "",
    "messagingSenderId": "811014006876"
  };

  firebase.initializeApp(firebaseConfig);
  console.log('[SW V3] Firebase app initialized successfully.');

  const messaging = firebase.messaging();
  console.log('[SW V3] Firebase Messaging initialized successfully.');

} catch (error) {
  console.error('[SW V3 ERROR] Error during service worker initialization:', error);
}
