// public/firebase-messaging-sw.js

// Scripts must be imported at the top level of the service worker. There can be no code before these lines.
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js');

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  authDomain: "studio-2619566836-c0e28.firebaseapp.com",
  projectId: "studio-2619566836-c0e28",
  storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
  messagingSenderId: "811014006876",
  appId: "1:811014006876:web:418af0123206d8e4fa1e99"
};

// Initialize Firebase
try {
  firebase.initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');

  // Retrieve an instance of Firebase Messaging so that it can handle background messages.
  const messaging = firebase.messaging();
  console.log('[SW] Firebase Messaging initialized.');
  
  messaging.onBackgroundMessage((payload) => {
    console.log('[SW] Received background message ', payload);
    
    // Customize the notification here
    const notificationTitle = payload.notification.title;
    const notificationOptions = {
      body: payload.notification.body,
      icon: '/logo.svg' // Ensure you have a logo at this path in your public folder
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch(e) {
  console.error('[SW ERROR] Firebase app initialization failed:', e);
}

// This event listener is required to make the service worker take control of the page
// as soon as it's activated. This is crucial for ensuring the latest service worker is used.
self.addEventListener('install', (event) => {
  console.log('[SW] install event');
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log('[SW] activate event');
  event.waitUntil(self.clients.claim());
});

// A basic fetch handler to ensure the service worker is considered "fetch-capable".
// This can be important for some browsers to allow push notifications.
self.addEventListener('fetch', (event) => {
  // This is a no-op, but its presence can be important.
});
