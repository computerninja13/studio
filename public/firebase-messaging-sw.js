
// This file must be in the public folder.
// It gives the browser instructions on how to handle background push notifications.

// NOTE: This is a basic service worker. For a full production implementation,
// you would import and initialize Firebase here to handle the push events
// with more control, including custom icons, click actions, and data payloads.

self.addEventListener('push', event => {
  const data = event.data.json();
  const title = data.notification.title || 'New Alert';
  const options = {
    body: data.notification.body || 'Something important happened!',
    icon: '/logo.svg',
    badge: '/logo.svg'
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  // This could be customized to open a specific URL based on the notification data
  event.waitUntil(
    clients.openWindow('/')
  );
});
