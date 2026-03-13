// public/firebase-messaging-sw.js

// IMPORTANT: This file must be in the /public folder.

// This version MUST match the version of the firebase package in your package.json
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js');

console.log('[SW] Service Worker script evaluating...');

// IMPORTANT: This config must be filled out and must match the config in your application.
// You can get this from the Firebase console for your project.
const firebaseConfig = {
    apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    authDomain: "studio-2619566836-c0e28.firebaseapp.com",
    projectId: "studio-2619566836-c0e28",
    storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
    messagingSenderId: "811014006876",
    appId: "1:811014006876:web:418af0123206d8e4fa1e99"
};


try {
    firebase.initializeApp(firebaseConfig);
    console.log('[SW] Firebase app initialized successfully.');
    
    const messaging = firebase.messaging();
    console.log('[SW] Firebase Messaging initialized successfully.');

} catch (e) {
    console.error('[SW] Error during Firebase initialization in Service Worker:', e);
}
