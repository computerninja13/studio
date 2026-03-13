
// Wrap the entire script in a try-catch to log any top-level errors during evaluation.
try {
  console.log('[SW] Service Worker script evaluating...');

  // Give the service worker a no-op install event handler to ensure it is seen as "installable" by the browser.
  self.addEventListener('install', (event) => {
    console.log('[SW] "install" event fired.');
    // self.skipWaiting(); // Optional: uncomment to force the new SW to activate immediately.
  });

  // Import the Firebase app and messaging scripts.
  // Using the compat libraries is often more stable in service worker environments.
  importScripts('https://www.gstatic.com/firebasejs/10.9.0/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/10.9.0/firebase-messaging-compat.js');

  console.log('[SW] Firebase scripts imported.');

  const firebaseConfig = {
    apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    authDomain: "studio-2619566836-c0e28.firebaseapp.com",
    projectId: "studio-2619566836-c0e28",
    storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
    messagingSenderId: "811014006876",
    appId: "1:811014006876:web:418af0123206d8e4fa1e99"
  };

  // Initialize the Firebase app in the service worker with the same config.
  const app = firebase.initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');

  const messaging = firebase.messaging(app);
  console.log('[SW] Firebase Messaging initialized successfully.');

  // Optional: Add a handler for background messages.
  messaging.onBackgroundMessage((payload) => {
    console.log('[SW] Received background message: ', payload);
    // Customize notification here
    const notificationTitle = payload.notification.title;
    const notificationOptions = {
      body: payload.notification.body,
      icon: '/logo.svg'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });

} catch (error) {
  console.error('[SW ERROR] An error occurred in the service worker:', error);
}
