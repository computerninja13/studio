
// This file must be in the public directory.

// Use the older `importScripts` for compatibility in service workers.
try {
  console.log('[SW] Service Worker script evaluating...');

  importScripts("https://www.gstatic.com/firebasejs/10.9.0/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/10.9.0/firebase-messaging-compat.js");

  console.log('[SW] Firebase compat scripts imported successfully.');

  // Your web app's Firebase configuration.
  const firebaseConfig = {
    apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    authDomain: "studio-2619566836-c0e28.firebaseapp.com",
    projectId: "studio-2619566836-c0e28",
    storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
    messagingSenderId: "811014006876",
    appId: "1:811014006876:web:418af0123206d8e4fa1e99"
  };

  // Initialize Firebase
  const app = firebase.initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');

  const messaging = firebase.messaging(app);
  console.log('[SW] Firebase Messaging initialized successfully.');

  // This handler will be called when a push notification is received
  // while the app is in the background.
  messaging.onBackgroundMessage((payload) => {
    console.log('[SW] Received background message ', payload);

    const notificationTitle = payload.notification.title;
    const notificationOptions = {
      body: payload.notification.body,
      icon: payload.notification.icon || '/logo.svg',
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });

  // Standard service worker lifecycle events for logging and control.
  self.addEventListener('install', (event) => {
    console.log('[SW] "install" event fired.');
  });

  self.addEventListener('activate', (event) => {
    console.log('[SW] "activate" event fired.');
  });

} catch (error) {
  console.error('[SW ERROR] An error occurred in the service worker:', error);
}
