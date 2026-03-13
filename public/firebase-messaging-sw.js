// This service worker script must be located at the root of the /public directory.
// It is responsible for handling push notifications when the web app is in the background.

// Import the Firebase app and messaging libraries.
// IMPORTANT: Use the 'compat' versions for the service worker.
// Make sure the version numbers match the 'firebase' version in your package.json.
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js');

// IMPORTANT: This configuration must match your app's Firebase configuration.
// This is intentionally duplicated from your main app's config for the service worker.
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
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// Retrieve an instance of Firebase Messaging so that it can handle background messages.
const messaging = firebase.messaging();

// This handler is optional, but allows you to customize the notification that is shown
// when your app is in the background.
messaging.onBackgroundMessage((payload) => {
  console.log(
    '[firebase-messaging-sw.js] Received background message ',
    payload
  );

  // Customize the notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg',
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
