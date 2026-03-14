// Using importScripts to load the Firebase Messaging service worker scripts.
// This uses the v8 compatibility libraries which are designed for this use case.
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js');

// Your web app's Firebase configuration is hardcoded here
const firebaseConfig = {
  apiKey: "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  authDomain: "studio-2619566836-c0e28.firebaseapp.com",
  projectId: "studio-2619566836-c0e28",
  storageBucket: "studio-2619566836-c0e28.firebasestorage.app",
  messagingSenderId: "811014006876",
  appId: "1:811014006876:web:418af0123206d8e4fa1e99"
};


// Initialize the Firebase app in the service worker
firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background messages.
const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
  console.log(
    '[firebase-messaging-sw.js] Received background message ',
    payload
  );
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg',
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
