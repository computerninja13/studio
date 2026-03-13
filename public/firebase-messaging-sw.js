// Scripts for service worker
// NOTE: You can't use ES6 modules in a service worker.
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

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
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// Retrieve an instance of Firebase Messaging so that it can handle background
// messages.
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  // Customize notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg'
  };

  self.registration.showNotification(notificationTitle,
    notificationOptions);
});
