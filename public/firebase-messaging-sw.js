
// Scripts for Firebase products when you use compatibility libraries.
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.9.0/firebase-messaging-compat.js');

console.log('[SW] Service Worker script evaluating...');

// Your web app's Firebase configuration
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
try {
    firebase.initializeApp(firebaseConfig);
    console.log('[SW] Firebase app initialized successfully.');
    
    const messaging = firebase.messaging();
    console.log('[SW] Firebase Messaging initialized successfully.');

    messaging.onBackgroundMessage((payload) => {
        console.log('[SW] Received background message ', payload);

        const notificationTitle = payload.notification.title;
        const notificationOptions = {
            body: payload.notification.body,
            icon: '/logo.svg'
        };

        self.registration.showNotification(notificationTitle, notificationOptions);
    });

} catch (e) {
    console.error('[SW] Error during Firebase initialization:', e);
}
