// This file is required for Firebase Cloud Messaging to work correctly.

// Scripts for the compatibility library are imported to ensure
// this service worker can function without a build step.
importScripts('https://www.gstatic.com/firebasejs/9.15.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.15.0/firebase-messaging-compat.js');

// The Firebase config is duplicated here because service workers run in a different
// context and cannot import from the `src` directory.
const firebaseConfig = {
  apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  authDomain: "studio-2619566836-c0e28.firebaseapp.com",
  projectId: "studio-2619566836-c0e28",
  storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
  messagingSenderId: "811014006876",
  appId: "1:811014006876:web:418af0123206d8e4fa1e99"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background
// messages.
const messaging = firebase.messaging();

/**
 * Optional: Handle background messages here.
 * This function is triggered when the app is in the background and a push message is received.
 */
messaging.onBackgroundMessage((payload) => {
  console.log(
    '[firebase-messaging-sw.js] Received background message ',
    payload
  );
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg' // You can customize the icon here
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
