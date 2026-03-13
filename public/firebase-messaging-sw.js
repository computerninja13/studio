// Scripts for Firebase v11.9.0
// These MUST be at the top level of the script. Do not wrap in try-catch.
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js');

// This configuration must be hardcoded here. Service workers cannot access
// environment variables or the DOM.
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
    if (typeof firebase !== 'undefined' && !firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
        console.log('[SW] Firebase app initialized.');
        
        // Retrieve an instance of Firebase Messaging.
        const messaging = firebase.messaging();
        console.log('[SW] Firebase Messaging initialized.');
    }
} catch (e) {
    console.error('[SW ERROR] Firebase initialization failed:', e);
}


// A fetch listener is required for some browsers to consider the
// service worker "installable" and enable push notifications.
self.addEventListener('fetch', () => {
    // This can be left empty.
});
