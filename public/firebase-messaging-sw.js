// DO NOT MODIFY - This file is auto-generated and serves as the service worker
// for Firebase Cloud Messaging. It is designed to work with Firebase Hosting.

// Scripts are automatically imported by Firebase Hosting.
// This provides the `firebase` global object.
importScripts('/__firebase/init.js');

// This script provides the messaging functionality.
// It must be imported after init.js.
importScripts('/__firebase/firebase-messaging-sw.js');

// Get an instance of Firebase Messaging.
const messaging = firebase.messaging();

// Set up the background message handler.
// This is triggered when the app is in the background or closed.
messaging.onBackgroundMessage((payload) => {
  console.log(
    '[firebase-messaging-sw.js] Received background message ',
    payload
  );

  // Customize the notification that is shown to the user.
  const notificationTitle = payload.notification?.title || 'New Notification';
  const notificationOptions = {
    body: payload.notification?.body || 'You have a new message.',
    icon: payload.notification?.icon || '/logo.svg',
  };

  // The service worker's registration object is used to show the notification.
  // Using self.registration ensures it works correctly in the service worker context.
  return self.registration.showNotification(notificationTitle, notificationOptions);
});
