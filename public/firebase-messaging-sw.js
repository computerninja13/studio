// DO NOT ADD 'use client'
// This file is a service worker and runs in a separate context.

// Import the Firebase scripts
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js");

console.log('[sw] Service worker script loaded.');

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
    // Initialize Firebase
    if (firebase.apps.length === 0) {
        firebase.initializeApp(firebaseConfig);
        console.log('[sw] Firebase app initialized.');
    } else {
        console.log('[sw] Firebase app already initialized.');
    }
    
    // Retrieve an instance of Firebase Messaging so that it can handle background messages.
    const messaging = firebase.messaging();
    console.log('[sw] Firebase messaging instance retrieved.');

    messaging.onBackgroundMessage((payload) => {
        console.log('[sw] Received background message ', payload);

        const notificationTitle = payload.notification?.title || 'New Message';
        const notificationOptions = {
            body: payload.notification?.body || '',
            icon: '/logo.svg'
        };

        self.registration.showNotification(notificationTitle, notificationOptions);
    });

} catch(e) {
    console.error('[sw] Error during Firebase initialization:', e);
}

self.addEventListener('activate', event => {
  console.log('[sw] Service worker activated.');
});
