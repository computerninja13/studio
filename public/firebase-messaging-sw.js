
// This service worker is required to receive push notifications.
// It must be placed in the public directory.

// Scripts for firebase and firebase messaging
import { initializeApp } from "firebase/app";
import { getMessaging } from "firebase/messaging/sw";
import { firebaseConfig } from "../src/firebase/config";

// Initialize the Firebase app in the service worker
const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

// The service worker doesn't need to do anything with the background message,
// as the browser will automatically display the notification payload sent from the function.
// An empty event listener is not required, but you could add custom logic here in the future.
