// A service worker is required for background push notifications.
// This service worker is loaded by the browser and handles receiving and displaying notifications
// when the web app is not in the foreground.

// IMPORTANT: This file must be in the `public` directory.

// The Firebase SDKs are imported using `importScripts` because service workers have a different
// scope and cannot access the project's `node_modules`. We are using the modern, modular (`/app` and `/messaging`)
// SDKs for better performance.
try {
  importScripts(
    'https://www.gstatic.com/firebasejs/11.9.0/firebase-app.js',
    'https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging.js'
  );
} catch (e) {
  console.error('[SW] Error importing Firebase scripts:', e);
}


// Check if the imported scripts have loaded and `firebase` is available.
if (typeof firebase !== 'undefined' && typeof firebase.initializeApp === 'function') {
    const firebaseConfig = {
      "projectId": "studio-2619566836-c0e28",
      "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
      "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
      "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
      "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
      "measurementId": "",
      "messagingSenderId": "811014006876"
    };

  // Initialize the Firebase app in the service worker with the same configuration as the web app.
  const app = firebase.initializeApp(firebaseConfig);
  console.log('[SW] Firebase app initialized successfully.');
  
  // Retrieve an instance of Firebase Messaging so that it can handle background messages.
  const messaging = firebase.messaging(app);
  console.log('[SW] Firebase Messaging initialized.');
  
  // If you want to handle background messages, you can add a handler here.
  // messaging.onBackgroundMessage((payload) => {
  //   console.log('[SW] Received background message ', payload);
  //   // Customize notification here
  //   const notificationTitle = payload.notification.title;
  //   const notificationOptions = {
  //     body: payload.notification.body,
  //     icon: '/logo.svg'
  //   };
  //
  //   self.registration.showNotification(notificationTitle, notificationOptions);
  // });
  
} else {
  console.error("[SW] Firebase SDK not loaded. Background notifications will not work.");
}
