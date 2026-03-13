// DO NOT MODIFY
// This file is a service worker that runs in the background.
// It is responsible for receiving push notifications from Firebase Cloud Messaging.

// Import the Firebase app and messaging libraries using the legacy/CDN method,
// which is required for service workers.
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// Your web app's Firebase configuration.
// This is intentionally duplicated from the main app config because service
// workers run in a separate context and cannot import from the main app code.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "messagingSenderId": "811014006876"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background
// messages.
const messaging = firebase.messaging();

// If you want to handle notifications in the background, you can add a
// handler here. For this app, we let the browser handle the notification display.
// messaging.onBackgroundMessage((payload) => {
//   console.log(
//     '[firebase-messaging-sw.js] Received background message ',
//     payload
//   );
//   // Customize notification here
//   const notificationTitle = payload.notification.title;
//   const notificationOptions = {
//     body: payload.notification.body,
//     icon: '/logo.svg'
//   };

//   self.registration.showNotification(notificationTitle,
//     notificationOptions);
// });
