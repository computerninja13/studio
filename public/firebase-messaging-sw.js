// This file MUST be in the /public directory

// Using the MODULAR SDK via importScripts, not the COMPAT version.
self.importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js');
self.importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging.js');

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  authDomain: "studio-2619566836-c0e28.firebaseapp.com",
  projectId: "studio-2619566836-c0e28",
  storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
  messagingSenderId: "811014006876",
  appId: "1:811014006876:web:418af0123206d8e4fa1e99"
};


// Initialize Firebase
const app = firebase.initializeApp(firebaseConfig);
console.log('[SW] Firebase app initialized successfully.');
const messaging = firebase.messaging(app);
console.log('[SW] Firebase Messaging initialized.');


// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[SW] Received background message ', payload);
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
