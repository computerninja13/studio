// Import the Firebase app and messaging modules using their CDN URLs
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js';
import { getMessaging, onBackgroundMessage } from 'https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging.js';

const firebaseConfig = {
  apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  authDomain: "studio-2619566836-c0e28.firebaseapp.com",
  projectId: "studio-2619566836-c0e28",
  storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
  messagingSenderId: "811014006876",
  appId: "1:811014006876:web:418af0123206d8e4fa1e99",
};

const app = initializeApp(firebaseConfig);
console.log('[SW] Firebase app (modular) initialized successfully.');

const messaging = getMessaging(app);
console.log('[SW] Firebase Messaging (modular) initialized.');

onBackgroundMessage(messaging, (payload) => {
  console.log('[SW] Received background message: ', payload);

  // Customize notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg',
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
