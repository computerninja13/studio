
// This file must be in the public directory.

// The importScripts calls must be at the top-level scope.
// Do not wrap them in a try-catch block or any other functions.
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js');

// --- Firebase App Initialization ---
// This configuration is automatically populated by your firebaseConfig.
// It is safe to be public.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};


// Initialize the Firebase app in the service worker
try {
  if (firebase.apps.length === 0) {
    firebase.initializeApp(firebaseConfig);
  }
} catch (e) {
  console.error('[SW ERROR] Firebase app initialization failed:', e);
}


// --- Messaging Initialization & Background Handler ---
// This part of the script will only run if the scripts were imported successfully
// and the firebase object is available.
if (typeof firebase !== 'undefined' && firebase.messaging) {
    try {
        const messaging = firebase.messaging();

        // This handler is called when a notification is received and the app is in the background.
        messaging.onBackgroundMessage((payload) => {
            console.log('[SW] Received background message: ', payload);

            // Customize the notification that will be shown to the user.
            const notificationTitle = payload.notification.title;
            const notificationOptions = {
                body: payload.notification.body,
                icon: '/logo.svg' // Ensure you have this icon in your public folder
            };

            self.registration.showNotification(notificationTitle, notificationOptions);
        });
    } catch (e) {
        console.error('[SW ERROR] Could not initialize Firebase Messaging:', e);
    }

} else {
    console.error('[SW ERROR] Firebase global object not found. Scripts may have failed to import.');
}


// --- Empty Fetch Handler ---
// A 'fetch' event listener is required for a service worker to be considered
// a "Progressive Web App" feature, which can be a requirement for push notifications
// in some browser environments. This no-op handler is sufficient.
self.addEventListener('fetch', (event) => {
  // This is a no-op fetch handler. It doesn't do anything with the fetch event.
  // It's here to ensure the service worker is recognized as 'fetch-capable'.
});
