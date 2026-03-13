// This file must be in the public directory.

// The service worker needs to import the Firebase app and messaging libraries.
// Note: This uses the "compat" version of the libraries for broader browser support in service workers.
try {
  self.importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js');
  self.importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js');
  console.log('[SW] Firebase compat scripts imported successfully.');
} catch (e) {
  console.error('[SW ERROR] Failed to import Firebase scripts:', e);
}

// Your app's Firebase configuration object.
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
try {
  // Initialize the Firebase app in the service worker with your app's Firebase project configuration.
  app = firebase.initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');
} catch (e) {
  console.error('[SW ERROR] Firebase app initialization failed:', e);
}


let messaging;
if (app && typeof firebase.messaging === 'function' && firebase.messaging.isSupported()) {
  try {
    messaging = firebase.messaging();
    console.log('[SW] Firebase Messaging initialized successfully.');

    // Set the background message handler for the app.
    // This is how you can handle messages that arrive when the app is not in the foreground.
    messaging.onBackgroundMessage((payload) => {
      console.log('[SW] Received background message: ', payload);

      const notificationTitle = payload.notification.title;
      const notificationOptions = {
        body: payload.notification.body,
        icon: '/logo.svg',
      };

      // The service worker's registration object is used to show the notification.
      self.registration.showNotification(notificationTitle, notificationOptions);
    });
  } catch (e) {
    console.error('[SW ERROR] Failed to initialize Firebase Messaging:', e);
  }
} else {
    console.log('[SW] Firebase Messaging is not supported in this browser.');
}


// The 'install' event is the first event a service worker gets.
// self.skipWaiting() forces the waiting service worker to become the active service worker.
self.addEventListener('install', (event) => {
  console.log('[SW] "install" event fired.');
  self.skipWaiting();
});

// The 'activate' event is fired when the service worker starts up.
// self.clients.claim() allows an active service worker to set itself as the controller for all clients within its scope.
self.addEventListener('activate', (event) => {
  console.log('[SW] "activate" event fired.');
  event.waitUntil(self.clients.claim());
});

// The 'fetch' event handler is required by some browsers to consider the service worker "installable"
// and fully functional, especially for push notifications. An empty handler is sufficient.
self.addEventListener('fetch', () => {
    // This empty fetch handler is required to make the PWA installable.
});
