// This file must be in the public directory.

// Give the service worker access to the Firebase App and Messaging products.
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js');

// These listeners ensure the new service worker takes over immediately.
self.addEventListener('install', (event) => {
  console.log('[SW] Service worker installing...');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activating...');
  event.waitUntil(self.clients.claim());
});


try {
    const firebaseConfig = {
        "projectId": "studio-2619566836-c0e28",
        "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
        "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
        "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
        "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
        "measurementId": "",
        "messagingSenderId": "811014006876"
    };

    if (firebase.apps.length === 0) {
        firebase.initializeApp(firebaseConfig);
        console.log('[SW] Firebase app initialized successfully.');
    }

    const messaging = firebase.messaging();
    console.log('[SW] Firebase Messaging initialized.');
    
    messaging.onBackgroundMessage((payload) => {
        console.log('[SW] Received background message ', payload);

        const notificationTitle = payload.notification.title;
        const notificationOptions = {
            body: payload.notification.body,
            icon: payload.notification.icon || '/logo.svg',
        };

        self.registration.showNotification(notificationTitle, notificationOptions);
    });

} catch (error) {
    console.error("[SW ERROR] Firebase initialization failed:", error);
}

// A simple fetch listener to ensure the service worker is considered "fetch-handling"
self.addEventListener('fetch', (event) => {
    // This is a no-op, but its presence is sometimes required by browsers.
});
