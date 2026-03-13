// This file must be in the public folder.

// Give the service worker a version.
const SW_VERSION = "SW_V6";

self.addEventListener('install', (event) => {
  console.log(`[${SW_VERSION}] "install" event fired.`);
  // Force the waiting service worker to become the active service worker.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  console.log(`[${SW_VERSION}] "activate" event fired.`);
  // Tell the active service worker to take control of the page immediately.
  event.waitUntil(self.clients.claim());
});

// We can't use ES modules in a service worker, so we use importScripts.
try {
  // Hard-coded config for reliability in the SW context.
  const firebaseConfig = {
    apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    authDomain: "studio-2619566836-c0e28.firebaseapp.com",
    projectId: "studio-2619566836-c0e28",
    storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
    messagingSenderId: "811014006876",
    appId: "1:811014006876:web:418af0123206d8e4fa1e99"
  };
  
  // Use the compat libraries for broader compatibility in service workers.
  importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

  console.log(`[${SW_VERSION}] Firebase compat scripts imported successfully.`);
  
  // Initialize the Firebase app in the service worker.
  if (firebase.apps.length === 0) {
    firebase.initializeApp(firebaseConfig);
    console.log(`[${SW_VERSION}] Firebase app initialized successfully.`);
  }

  // Retrieve an instance of Firebase Messaging so that it can handle background messages.
  const messaging = firebase.messaging();
  console.log(`[${SW_VERSION}] Firebase Messaging initialized successfully.`);

  // Set up the background message handler.
  messaging.onBackgroundMessage((payload) => {
    console.log(`[${SW_VERSION}] Received background message `, payload);

    const notificationTitle = payload.notification.title || 'New Notification';
    const notificationOptions = {
      body: payload.notification.body,
      icon: '/logo.svg'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
  console.log(`[${SW_VERSION}] Background message handler set.`);

} catch (error) {
    console.error(`[${SW_VERSION} ERROR]`, error);
}
