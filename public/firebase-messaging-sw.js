// This service worker is required for Firebase Cloud Messaging.

// Import the Firebase app and messaging scripts.
// The try/catch block is removed as importScripts must be at the top level.
self.importScripts("https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js");
self.importScripts("https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js");

// Initialize the Firebase app in the service worker.
// This must be done with the config directly in this file.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};

let app;
if (firebase.apps.length === 0) {
  app = firebase.initializeApp(firebaseConfig);
} else {
  app = firebase.app();
}

// Get the messaging instance.
const messaging = firebase.messaging(app);

// Optional: Handle background messages.
messaging.onBackgroundMessage((payload) => {
  console.log('[SW] Received background message ', payload);
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
