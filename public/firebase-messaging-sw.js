// public/firebase-messaging-sw.js

// [START service_worker]

// NOTE: importScripts must be at the top level of the service worker script.
// They cannot be inside any blocks (like try...catch) or functions.
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js');

// Initialize the Firebase app in the service worker by passing in the messagingSenderId.
const firebaseConfig = {
    apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    authDomain: "studio-2619566836-c0e28.firebaseapp.com",
    projectId: "studio-2619566836-c0e28",
    storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
    messagingSenderId: "811014006876",
    appId: "1:811014006876:web:418af0123206d8e4fa1e99"
};

// Check if firebase is defined and that no apps are already initialized.
if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    const app = firebase.initializeApp(firebaseConfig);
    const messaging = firebase.messaging(app);

    // Optional: Set a background message handler.
    messaging.onBackgroundMessage((payload) => {
        console.log('[SW] Received background message: ', payload);

        const notificationTitle = payload.notification.title;
        const notificationOptions = {
            body: payload.notification.body,
            icon: '/logo.svg'
        };

        self.registration.showNotification(notificationTitle, notificationOptions);
    });

    console.log('[SW] Firebase Messaging initialized successfully.');
} else {
    if (typeof firebase === 'undefined') {
        console.error('[SW] Firebase global object is not defined. The importScripts calls may have failed.');
    } else {
        console.log('[SW] Firebase app already initialized.');
    }
}

// A basic fetch handler to ensure the service worker is considered "installable"
// by some browsers. This is often necessary for push notifications to work reliably.
self.addEventListener('fetch', (event) => {
  // This is a no-op fetch handler. It doesn't do anything with the fetch event,
  // but its presence is sometimes required.
});
// [END service_worker]
