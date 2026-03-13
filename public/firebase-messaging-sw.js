// public/firebase-messaging-sw.js

// Must be outside of any function
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js");

console.log("[SW] Service Worker script evaluating...");

// This empty 'install' event listener is critical.
// It tells the browser to actually install the service worker.
self.addEventListener('install', (event) => {
    console.log('[SW] Install event triggered.');
});

// Your web app's Firebase configuration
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
    firebase.initializeApp(firebaseConfig);
    console.log("[SW] Firebase app initialized successfully.");

    // Retrieve an instance of Firebase Messaging so that it can handle background messages.
    const messaging = firebase.messaging();
    console.log("[SW] Firebase Messaging initialized successfully.");
    
    // Optional: Background message handler
    messaging.onBackgroundMessage((payload) => {
      console.log('[SW] Received background message ', payload);
      const notificationTitle = payload.notification.title;
      const notificationOptions = {
        body: payload.notification.body,
        icon: '/logo.svg'
      };
      self.registration.showNotification(notificationTitle, notificationOptions);
    });

} catch (error) {
    console.error("[SW] Error during Firebase initialization in Service Worker:", error);
}
