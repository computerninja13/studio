
// This file is required to handle push notifications in the background.

// Import the Firebase app and messaging libraries.
// The "compat" versions are used for the modular SDK to work in a service worker.
import { initializeApp } from "firebase/app";
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";

// Your web app's Firebase configuration, pulled from your main app's config.
// It is safe to expose this, as security is enforced by your Security Rules.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};

// Initialize the Firebase app in the service worker.
const firebaseApp = initializeApp(firebaseConfig);
console.log("[SW] Firebase initialized.");

// Retrieve an instance of Firebase Messaging so that it can handle background messages.
const messaging = getMessaging(firebaseApp);
console.log("[SW] Firebase Messaging instance retrieved.");

// This is the handler for when a push notification is received and the
// app is in the background (or closed).
onBackgroundMessage(messaging, (payload) => {
  console.log('[SW] Received background message: ', payload);

  // Customize the notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg' // You can use a public URL for your app's icon
  };

  // The service worker's registration object has a 'showNotification' method.
  self.registration.showNotification(notificationTitle, notificationOptions);
});
