
// This file must be in the /public directory

// Scripts for Firebase products
importScripts("https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js");

// Your web app's Firebase configuration.
// This is exposed to the client, and security is handled by Firestore rules.
const firebaseConfig = {
  apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  authDomain: "studio-2619566836-c0e28.firebaseapp.com",
  projectId: "studio-2619566836-c0e28",
  storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
  messagingSenderId: "811014006876",
  appId: "1:811014006876:web:418af0123206d8e4fa1e99",
};

// Initialize Firebase
let app;
if (firebase.apps.length === 0) {
  app = firebase.initializeApp(firebaseConfig);
} else {
  app = firebase.app();
}

// Get a messaging instance
const messaging = firebase.messaging(app);

// Handle incoming messages while the app is in the background
messaging.onBackgroundMessage((payload) => {
  console.log(
    '[firebase-messaging-sw.js] Received background message ',
    payload
  );
  
  // Customize the notification that is shown to the user
  const notificationTitle = payload.notification?.title || 'New Notification';
  const notificationOptions = {
    body: payload.notification?.body || 'You have a new message.',
    icon: payload.notification?.icon || '/logo.svg'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
