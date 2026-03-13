// This file is intentionally left blank. 
// It previously contained conflicting server-side code and has been deprecated.
// This file is required for Firebase Cloud Messaging to work in a deployed application.

// Scripts for Firebase v11.9.0
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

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
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
    console.log('[SW] Firebase app initialized successfully.');
  } else {
    firebase.app(); // if already initialized, use that one
    console.log('[SW] Firebase app already initialized.');
  }
} catch (e) {
  console.error('[SW ERROR] Firebase app initialization failed:', e);
}


try {
  const messaging = firebase.messaging();
  console.log('[SW] Firebase Messaging initialized.');
  
  // Optional: Handle background messages here.
  messaging.onBackgroundMessage((payload) => {
    console.log('[SW] Received background message: ', payload);
    // Customize notification here
    const notificationTitle = payload.notification.title;
    const notificationOptions = {
      body: payload.notification.body,
      icon: '/logo.svg'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch (e) {
  console.error('[SW ERROR] Could not initialize Firebase Messaging:', e);
}
