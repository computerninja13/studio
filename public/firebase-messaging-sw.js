// DO NOT EDIT
// This file is a service worker for Firebase Cloud Messaging.
// It must be in the public directory to be accessible at the root of the domain.

// Import the Firebase app and messaging libraries using the compatible UMD bundles.
// This is the most compatible way to use Firebase in a service worker.
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js');

// Your web app's Firebase configuration.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};

// Initialize the Firebase app in the service worker with your app's configuration.
firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background messages.
const messaging = firebase.messaging();

console.log('[SW] Firebase Messaging initialized.');

// If you want to handle background messages, you can add a handler here.
// For example:
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);

  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: payload.notification.icon || '/logo.svg'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
