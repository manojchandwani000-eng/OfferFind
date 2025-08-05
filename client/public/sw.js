// Service Worker for Push Notifications
const CACHE_NAME = 'badaoffer-v1';
const urlsToCache = [
  '/',
  '/icon-192x192.png',
  '/badge-72x72.png',
];

// Install event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
  );
});

// Activate event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Fetch event
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Return cached version or fetch from network
        return response || fetch(event.request);
      })
  );
});

// Push event - Handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('Push notification received:', event);
  
  let notificationData = {
    title: 'BADAoffer Notification',
    body: 'You have a new offer available!',
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
    tag: 'badaoffer-notification',
    data: {}
  };

  // Parse notification data if available
  if (event.data) {
    try {
      const pushData = event.data.json();
      notificationData = {
        ...notificationData,
        ...pushData,
      };
    } catch (error) {
      console.error('Error parsing push data:', error);
      notificationData.body = event.data.text() || notificationData.body;
    }
  }

  // Add action buttons based on notification type
  if (notificationData.data?.type === 'location_alert') {
    notificationData.actions = [
      {
        action: 'view_offer',
        title: 'View Offer',
        icon: '/icon-view.png'
      },
      {
        action: 'get_directions',
        title: 'Get Directions',
        icon: '/icon-directions.png'
      }
    ];
    notificationData.requireInteraction = true;
  } else if (notificationData.data?.type === 'new_offer') {
    notificationData.actions = [
      {
        action: 'view_offer',
        title: 'View Offer',
        icon: '/icon-view.png'
      },
      {
        action: 'save_offer',
        title: 'Save for Later',
        icon: '/icon-save.png'
      }
    ];
  }

  const notificationPromise = self.registration.showNotification(
    notificationData.title,
    {
      body: notificationData.body,
      icon: notificationData.icon,
      badge: notificationData.badge,
      tag: notificationData.tag,
      data: notificationData.data,
      actions: notificationData.actions,
      requireInteraction: notificationData.requireInteraction || false,
      silent: false,
    }
  );

  event.waitUntil(notificationPromise);
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);
  
  event.notification.close();

  const action = event.action;
  const notificationData = event.notification.data;

  let url = '/';
  
  // Handle different actions
  if (action === 'view_offer' && notificationData?.offerId) {
    url = `/offers/${notificationData.offerId}`;
  } else if (action === 'get_directions' && notificationData?.merchantLocationId) {
    url = `/merchant/${notificationData.merchantLocationId}`;
  } else if (action === 'save_offer' && notificationData?.offerId) {
    // Handle save offer action
    url = `/saved`;
  } else if (notificationData?.type === 'location_alert') {
    url = '/nearby';
  } else if (notificationData?.type === 'new_offer') {
    url = '/offers';
  }

  // Open or focus the app window
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Check if there's already a window open
        for (const client of clientList) {
          if (client.url === url && 'focus' in client) {
            return client.focus();
          }
        }
        
        // Open new window if no existing window found
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
});

// Background sync for failed API calls
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(
      // Handle background sync tasks
      console.log('Background sync triggered')
    );
  }
});

// Handle notification close
self.addEventListener('notificationclose', (event) => {
  console.log('Notification closed:', event.notification.tag);
  
  // Track notification dismissal analytics
  if (event.notification.data?.trackingId) {
    fetch('/api/notifications/track', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        trackingId: event.notification.data.trackingId,
        action: 'dismissed',
        timestamp: Date.now(),
      }),
    }).catch((error) => {
      console.error('Error tracking notification dismissal:', error);
    });
  }
});