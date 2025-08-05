import { storage } from "./storage";

interface PushNotificationPayload {
  userId: string;
  title: string;
  message: string;
  data?: Record<string, any>;
  type: 'location_alert' | 'new_offer' | 'expiring_soon' | 'price_drop';
}

interface LocationBasedNotification {
  userId: string;
  userLat: number;
  userLng: number;
  maxDistance?: number; // in meters, default 1000
}

class NotificationService {
  private readonly FIREBASE_SERVER_KEY = process.env.FIREBASE_SERVER_KEY;
  private readonly ONESIGNAL_REST_API_KEY = process.env.ONESIGNAL_REST_API_KEY;
  private readonly ONESIGNAL_APP_ID = process.env.ONESIGNAL_APP_ID;

  // Calculate distance between two coordinates using Haversine formula
  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Send push notification via Firebase
  async sendFirebaseNotification(payload: PushNotificationPayload): Promise<boolean> {
    if (!this.FIREBASE_SERVER_KEY) {
      console.log('Firebase server key not configured, skipping push notification');
      return false;
    }

    try {
      // Get user's FCM token
      const user = await storage.getUserById(payload.userId);
      if (!user?.preferences?.fcmToken) {
        console.log(`No FCM token found for user ${payload.userId}`);
        return false;
      }

      const fcmPayload = {
        to: user.preferences.fcmToken,
        notification: {
          title: payload.title,
          body: payload.message,
          icon: '/icon-192x192.png',
          badge: '/badge-72x72.png',
          click_action: 'https://badaoffer.com'
        },
        data: {
          type: payload.type,
          ...payload.data
        }
      };

      const response = await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `key=${this.FIREBASE_SERVER_KEY}`
        },
        body: JSON.stringify(fcmPayload)
      });

      const result = await response.json();
      console.log('Firebase notification sent:', result);
      return response.ok;

    } catch (error) {
      console.error('Firebase notification error:', error);
      return false;
    }
  }

  // Send push notification via OneSignal
  async sendOneSignalNotification(payload: PushNotificationPayload): Promise<boolean> {
    if (!this.ONESIGNAL_REST_API_KEY || !this.ONESIGNAL_APP_ID) {
      console.log('OneSignal credentials not configured, skipping push notification');
      return false;
    }

    try {
      // Get user's OneSignal player ID
      const user = await storage.getUserById(payload.userId);
      if (!user?.preferences?.oneSignalPlayerId) {
        console.log(`No OneSignal player ID found for user ${payload.userId}`);
        return false;
      }

      const oneSignalPayload = {
        app_id: this.ONESIGNAL_APP_ID,
        include_player_ids: [user.preferences.oneSignalPlayerId],
        headings: { en: payload.title },
        contents: { en: payload.message },
        data: {
          type: payload.type,
          ...payload.data
        },
        web_url: 'https://badaoffer.com',
        chrome_web_icon: '/icon-192x192.png',
        firefox_icon: '/icon-192x192.png'
      };

      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${this.ONESIGNAL_REST_API_KEY}`
        },
        body: JSON.stringify(oneSignalPayload)
      });

      const result = await response.json();
      console.log('OneSignal notification sent:', result);
      return response.ok;

    } catch (error) {
      console.error('OneSignal notification error:', error);
      return false;
    }
  }

  // Check for location-based offers and send notifications
  async checkLocationBasedOffers(params: LocationBasedNotification): Promise<void> {
    const { userId, userLat, userLng, maxDistance = 1000 } = params;

    try {
      // Get user's cards for personalized offers
      const userCards = await storage.getUserCards(userId);
      if (userCards.length === 0) {
        return; // No cards, no personalized offers
      }

      // Get all merchant locations
      const merchantLocations = await storage.getAllMerchantLocations();
      
      // Find nearby merchant locations
      const nearbyLocations = merchantLocations.filter(location => {
        const distance = this.calculateDistance(
          userLat, 
          userLng, 
          parseFloat(location.latitude), 
          parseFloat(location.longitude)
        );
        return distance <= maxDistance;
      });

      if (nearbyLocations.length === 0) {
        return; // No nearby merchants
      }

      // Check for offers at nearby merchants that match user's cards
      for (const location of nearbyLocations) {
        // Get offers for this merchant
        const merchantOffers = await storage.getOffersByMerchant(location.merchantId);
        
        // Filter offers that match user's cards
        const matchingOffers = merchantOffers.filter(offer => {
          return userCards.some(card => 
            card.bankId === offer.bankId && 
            card.cardType === offer.cardType
          );
        });

        // Send notifications for matching offers
        for (const offer of matchingOffers) {
          // Check if we already sent this notification recently
          const recentNotification = await storage.getRecentLocationNotification(
            userId, 
            offer.id, 
            location.id
          );

          if (!recentNotification) {
            // Send notification
            await this.sendLocationAlert({
              userId,
              offer,
              merchantLocation: location,
              distance: this.calculateDistance(
                userLat, userLng, 
                parseFloat(location.latitude), 
                parseFloat(location.longitude)
              )
            });

            // Save notification record
            await storage.createNotification({
              userId,
              offerId: offer.id,
              merchantLocationId: location.id,
              type: 'location_based',
              title: `🎯 Nearby Offer Alert!`,
              message: `${offer.title} at ${location.name} - Only ${Math.round(this.calculateDistance(userLat, userLng, parseFloat(location.latitude), parseFloat(location.longitude)))}m away!`,
              isRead: false,
              isPushSent: true
            });
          }
        }
      }

    } catch (error) {
      console.error('Error checking location-based offers:', error);
    }
  }

  // Send location-based alert
  private async sendLocationAlert(params: {
    userId: string;
    offer: any;
    merchantLocation: any;
    distance: number;
  }): Promise<void> {
    const { userId, offer, merchantLocation, distance } = params;
    
    const distanceText = distance < 100 ? 
      `${Math.round(distance)}m` : 
      `${(distance / 1000).toFixed(1)}km`;

    const payload: PushNotificationPayload = {
      userId,
      title: '🎯 Nearby Offer Alert!',
      message: `${offer.title} at ${merchantLocation.name} - Only ${distanceText} away!`,
      type: 'location_alert',
      data: {
        offerId: offer.id,
        merchantLocationId: merchantLocation.id,
        distance,
        discountValue: offer.discountValue
      }
    };

    // Try both notification services
    await Promise.allSettled([
      this.sendFirebaseNotification(payload),
      this.sendOneSignalNotification(payload)
    ]);
  }

  // Bulk send new offer notifications
  async sendNewOfferNotifications(offerId: string): Promise<void> {
    try {
      const offer = await storage.getOfferById(offerId);
      if (!offer) return;

      // Get users who have matching cards
      const eligibleUsers = await storage.getUsersByBankAndCardType(
        offer.bankId, 
        offer.cardType
      );

      for (const user of eligibleUsers) {
        const payload: PushNotificationPayload = {
          userId: user.id,
          title: '🆕 New Offer Available!',
          message: `${offer.title} - ${offer.discountValue}`,
          type: 'new_offer',
          data: {
            offerId: offer.id,
            bankId: offer.bankId,
            discountValue: offer.discountValue
          }
        };

        await Promise.allSettled([
          this.sendFirebaseNotification(payload),
          this.sendOneSignalNotification(payload)
        ]);

        // Save notification record
        await storage.createNotification({
          userId: user.id,
          offerId: offer.id,
          type: 'new_offer',
          title: payload.title,
          message: payload.message,
          isRead: false,
          isPushSent: true
        });
      }

    } catch (error) {
      console.error('Error sending new offer notifications:', error);
    }
  }

  // Send expiring offer alerts
  async sendExpiringOfferAlerts(): Promise<void> {
    try {
      // Get offers expiring in next 3 days
      const expiringOffers = await storage.getExpiringOffers(3);

      for (const offer of expiringOffers) {
        // Get users who have this offer bookmarked or matching cards
        const interestedUsers = await storage.getUsersInterestedInOffer(offer.id);

        for (const user of interestedUsers) {
          const payload: PushNotificationPayload = {
            userId: user.id,
            title: '⏰ Offer Expiring Soon!',
            message: `${offer.title} expires ${offer.validUntil}. Don't miss out!`,
            type: 'expiring_soon',
            data: {
              offerId: offer.id,
              validUntil: offer.validUntil
            }
          };

          await Promise.allSettled([
            this.sendFirebaseNotification(payload),
            this.sendOneSignalNotification(payload)
          ]);
        }
      }

    } catch (error) {
      console.error('Error sending expiring offer alerts:', error);
    }
  }

  // Background cron job to check location-based offers
  startLocationMonitoring(): void {
    // Run every 2 minutes
    setInterval(async () => {
      try {
        // Get all users with location tracking enabled
        const activeUsers = await storage.getUsersWithLocationTracking();

        for (const user of activeUsers) {
          if (user.preferences?.currentLocation) {
            const { latitude, longitude } = user.preferences.currentLocation;
            
            await this.checkLocationBasedOffers({
              userId: user.id,
              userLat: latitude,
              userLng: longitude,
              maxDistance: 1000 // 1km radius
            });
          }
        }

      } catch (error) {
        console.error('Location monitoring error:', error);
      }
    }, 2 * 60 * 1000); // 2 minutes

    console.log('🔔 Location-based notification monitoring started');
  }

  // Start expiring offers monitoring
  startExpiringOffersMonitoring(): void {
    // Run daily at 9 AM
    const runDaily = () => {
      const now = new Date();
      const next9AM = new Date();
      next9AM.setHours(9, 0, 0, 0);
      
      if (next9AM <= now) {
        next9AM.setDate(next9AM.getDate() + 1);
      }
      
      const timeUntil9AM = next9AM.getTime() - now.getTime();
      
      setTimeout(() => {
        this.sendExpiringOfferAlerts();
        setInterval(() => {
          this.sendExpiringOfferAlerts();
        }, 24 * 60 * 60 * 1000); // Daily
      }, timeUntil9AM);
    };

    runDaily();
    console.log('⏰ Expiring offers monitoring started');
  }
}

export const notificationService = new NotificationService();