// firebase-messaging-sw.js

// This service worker now uses ES Module imports directly from the Firebase CDN.
// This is the modern and recommended approach that avoids both `importScripts`
// network failures and bare module specifier errors.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js';
import { getMessaging, onBackgroundMessage } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-sw.js';

// **IMPORTANT**: This configuration is automatically populated by your app's build process.
// Do not manually change it.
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

  // The onBackgroundMessage handler is optional. It's used if you want to
  // perform custom logic when a push is received while the app is in the background.
  // For simply displaying a notification, this is not strictly necessary as
  // Firebase handles it automatically if the payload has a 'notification' property.
  onBackgroundMessage(messaging, (payload) => {
    console.log('[SW] Received background message ', payload);

    // Customize notification here
    const notificationTitle = payload.notification?.title || 'New Message';
    const notificationOptions = {
      body: payload.notification?.body || 'You have a new message.',
      icon: payload.notification?.icon || '/logo.svg'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });

} catch (error) {
  console.error('[SW] Error initializing Firebase app or messaging:', error);
}
