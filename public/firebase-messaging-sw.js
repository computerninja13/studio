// Scripts for firebase and firebase messaging.
// These are the "compat" libraries that use the legacy V8 API.
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js');

// Your web app's Firebase configuration. This is public and safe to be here.
const firebaseConfig = {
    "projectId": "studio-2619566836-c0e28",
    "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
    "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
    "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
    "messagingSenderId": "811014006876"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Retrieve an instance of Firebase Messaging so that it can handle background messages.
const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);

  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg' // Ensure you have this icon in your public folder
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
