
// Give the service worker a name
self.name = 'firebase-messaging-sw';

// These importScripts must be at the top level and outside of any event listeners.
try {
  importScripts(
    'https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/compat/11.9.0/firebase-messaging-compat.js'
  );
} catch (e) {
  console.error('[SW ERROR] Failed to import Firebase scripts:', e);
}

// Initialize the Firebase app in the service worker
const firebaseConfig = {
  apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  authDomain: "studio-2619566836-c0e28.firebaseapp.com",
  projectId: "studio-2619566836-c0e28",
  storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
  messagingSenderId: "811014006876",
  appId: "1:811014006876:web:418af0123206d8e4fa1e99"
};

// Check if Firebase was imported correctly before trying to initialize
if (self.firebase) {
  try {
    self.firebase.initializeApp(firebaseConfig);

    // Retrieve an instance of Firebase Messaging so that it can handle background messages.
    const messaging = self.firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
      console.log('[SW] Received background message ', payload);

      const notificationTitle = payload.notification.title;
      const notificationOptions = {
        body: payload.notification.body,
        icon: payload.notification.icon || '/logo.svg'
      };

      self.registration.showNotification(notificationTitle, notificationOptions);
    });
  } catch (e) {
    console.error('[SW ERROR] Firebase app initialization failed:', e);
  }
} else {
  console.error("[SW ERROR] Firebase global object not found. Scripts may have failed to import.");
}

// Add a no-op fetch listener to ensure the service worker is recognized as "fetch-handling".
// This can be important for some browser behaviors and PWA criteria.
self.addEventListener('fetch', () => {
    // This is intentionally left empty.
});
