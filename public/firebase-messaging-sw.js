
// This file must be in the /public directory.

// Import the Firebase platform scripts.
importScripts('https://www.gstatic.com/firebasejs/9.15.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.15.0/firebase-messaging-compat.js');


// Your web app's Firebase configuration.
const firebaseConfig = {
  "projectId": "studio-2619566836-c0e28",
  "appId": "1:811014006876:web:418af0123206d8e4fa1e99",
  "storageBucket": "studio-2619566836-c0e28.firebasestorage.app",
  "apiKey": "AIzaSyAvRp7a0gkRgvQGmHmBQCd67cH47ZAoXB8",
  "authDomain": "studio-2619566836-c0e28.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "811014006876"
};


// Initialize the Firebase app in the service worker.
firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();


// This handler is now the single source of truth for displaying notifications.
// It will only be triggered by "data-only" messages from the backend.
messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background data message ', payload);

  // Extract the data from the message payload.
  const notificationTitle = payload.data.title;
  const notificationOptions = {
    body: payload.data.body,
    icon: '/logo.svg',
    // Store the link from the FCM payload to use in the click event.
    data: {
      url: payload.fcmOptions?.link || '/'
    }
  };

  // Display the notification.
  return self.registration.showNotification(notificationTitle, notificationOptions);
});


// Add an event listener for when the user clicks on the notification.
self.addEventListener('notificationclick', function(event) {
  event.notification.close(); // Close the notification

  const urlToOpen = event.notification.data.url;
  
  // This looks for an open tab with the same URL and focuses it.
  // If it doesn't find one, it opens a new tab.
  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(function(clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
