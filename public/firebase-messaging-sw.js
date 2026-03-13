// This service worker is now an ES Module.

// DO NOT use importScripts(). It is not compatible with this module-based approach.
import { initializeApp } from "firebase/app";
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";

// This config is intentionally embedded and should match your src/firebase/config.ts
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
  const app = initializeApp(firebaseConfig);
  const messaging = getMessaging(app);

  onBackgroundMessage(messaging, (payload) => {
    console.log(
      "[firebase-messaging-sw.js] Received background message ",
      payload
    );

    if (!payload.notification) {
      return;
    }

    const notificationTitle = payload.notification.title || "New Notification";
    const notificationOptions = {
      body: payload.notification.body || "",
      icon: payload.notification.icon || "/logo.svg",
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch (e) {
  console.error('[SW] Error initializing Firebase Messaging', e);
}
