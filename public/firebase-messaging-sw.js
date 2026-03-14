// Scripts for firebase and firebase messaging
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js');

// This configuration is copied from your project's firebase/config.ts
const firebaseConfig = {
    "projectId": "studio-2619566836-c0e28",
    "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
    "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
    "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
    "measurementId": "",
    "messagingSenderId": "811014006876"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background
// messages.
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);

  // Customize notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg' // Ensure you have a logo.svg in your public folder
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
