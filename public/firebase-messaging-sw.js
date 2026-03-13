// A specific version of the Firebase SDK is imported.
// It is crucial that this version matches the one specified in your `package.json`
// to avoid version conflicts. Mismatched versions can lead to silent failures
// where the service worker fails to register or operate correctly.
const FIREBASE_SDK_VERSION = '11.9.0';
const SCRIPT_VERSION = 'V4'; // For cache-busting and debugging

console.log(`[SW ${SCRIPT_VERSION}] Service Worker script evaluating...`);

try {
  // Import the Firebase app and messaging SDKs via the compat libraries.
  // These are designed for environments like service workers.
  importScripts(`https://www.gstatic.com/firebasejs/compat/${FIREBASE_SDK_VERSION}/firebase-app-compat.js`);
  importScripts(`https://www.gstatic.com/firebasejs/compat/${FIREBASE_SDK_VERSION}/firebase-messaging-compat.js`);

  console.log(`[SW ${SCRIPT_VERSION}] Firebase compat scripts imported successfully.`);

  // Your web app's Firebase configuration.
  // This must be present in the service worker to initialize Firebase.
  const firebaseConfig = {
    "projectId": "studio-2619566836-c0e28",
    "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
    "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
    "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
    "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
    "measurementId": "",
    "messagingSenderId": "811014006876"
  };

  // Initialize Firebase
  const app = firebase.initializeApp(firebaseConfig);
  console.log(`[SW ${SCRIPT_VERSION}] Firebase app initialized successfully.`);

  // Initialize Firebase Cloud Messaging and get a reference to the service
  const messaging = firebase.messaging(app);
  console.log(`[SW ${SCRIPT_VERSION}] Firebase Messaging initialized successfully.`);

  // Add the background message handler.
  // This is the crucial step that makes the service worker a valid push target.
  messaging.onBackgroundMessage((payload) => {
    console.log(`[SW ${SCRIPT_VERSION}] Received background message:`, payload);
    const notificationTitle = payload.notification.title;
    const notificationOptions = {
      body: payload.notification.body,
      icon: '/logo.svg' // Ensure you have this icon in your public folder
    };
    self.registration.showNotification(notificationTitle, notificationOptions);
  });

} catch (error) {
  // This block will catch any errors during the script's initialization.
  console.error(`[SW ${SCRIPT_VERSION} ERROR]`, error);
}
