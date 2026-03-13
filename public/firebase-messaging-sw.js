
// A minimalist service worker for Firebase Messaging.
// NOTE: This file is intentionally placed in the 'public' directory and must be named 'firebase-messaging-sw.js'.

// Using importScripts is the standard and most compatible way to load external scripts in a service worker.
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js");

console.log("[SW] Script has been loaded by the browser.");

// This config must match your project's config from src/firebase/config.ts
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
    console.log("[SW] Initializing Firebase app...");
    firebase.initializeApp(firebaseConfig);
    console.log("[SW] Firebase app initialized successfully.");

    // This step is required to associate this service worker with your Firebase project.
    const messaging = firebase.messaging();
    console.log("[SW] Firebase Messaging instance created. Service worker is ready.");

} catch (error) {
    console.error("[SW] CRITICAL ERROR during Firebase initialization in Service Worker:", error);
}
