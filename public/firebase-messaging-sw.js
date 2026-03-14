// This service worker is running in a separate thread and has no access to the DOM.
// The purpose of this file is to handle background push notifications.
// It is NOT the place to handle in-app messages.

console.log('[SW] Service worker started.');

// IMPORTANT: Do NOT use a try-catch block around importScripts.
// It is a browser requirement that this call be at the top-level scope.
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging.js');

// ---
// This is the boilerplate Firebase config. It is exposed to the public and is safe to use.
// It is NOT the same as a service account key.
// ---
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};

try {
  const app = firebase.initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');

  const messaging = firebase.messaging(app);
  console.log('[SW] Firebase Messaging initialized.');
  
  // This handler will be called when a push notification is received while the app is in the background.
  messaging.onBackgroundMessage((payload) => {
    console.log('[SW] Received background message: ', payload);

    const notificationTitle = payload.notification.title;
    const notificationOptions = {
      body: payload.notification.body,
      icon: '/logo.svg' 
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });

} catch (e) {
  console.error('[SW] Error during initialization: ', e);
}
