// This file must be in the public directory.

// In a real app, you would not hardcode this. You would use an API route
// to securely provide this configuration to the service worker.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};


// Import the Firebase app and messaging scripts
// These paths are relative to the service worker's location (/), not the project structure.
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js");

// Initialize the Firebase app in the service worker
// Passing the config object as a param is the way to do it.
self.firebase.initializeApp(firebaseConfig);
console.log('[SW] Firebase initialized.');

// Retrieve an instance of Firebase Messaging so that it can handle background messages.
const messaging = self.firebase.messaging();
console.log('[SW] Firebase Messaging instance retrieved.');

// Add a handler for background messages. This is the function that will be
// called when a push notification is received while the app is in the background.
messaging.onBackgroundMessage((payload) => {
  console.log(
    '[SW] Received background message ',
    payload
  );
  
  // Customize the notification that will be shown to the user.
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: payload.notification.icon || '/logo.svg'
  };

  // The showNotification() method is what actually displays the notification
  // on the user's device.
  self.registration.showNotification(notificationTitle, notificationOptions);
});

// A service worker needs a 'fetch' event listener to be considered fully
// functional for PWA capabilities, even if it's a no-op.
self.addEventListener('fetch', (event) => {
  // This handler is intentionally left blank.
  // It ensures the service worker is recognized as having a fetch handler,
  // which can be important for some browser features.
});
