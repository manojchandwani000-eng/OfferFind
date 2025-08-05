import { apiRequest } from '@/lib/queryClient';
import { useNotifications } from '@/hooks/use-notifications';

interface LocationOfferCheck {
  userId: string;
  latitude: number;
  longitude: number;
}

interface OfferMatch {
  offer: {
    id: string;
    title: string;
    description: string;
    discountValue: string;
    bankName: string;
  };
  merchant: {
    id: string;
    name: string;
  };
  location: {
    id: string;
    latitude: number;
    longitude: number;
    address: string;
  };
  distance: number;
  matchingCards: Array<{
    cardType: string;
    bankName: string;
  }>;
}

interface LocationCheckResponse {
  matches: OfferMatch[];
  notifications_created: number;
}

class NotificationService {
  private static instance: NotificationService;
  private showNotification?: (data: any) => void;
  private lastLocationCheck: { latitude: number; longitude: number; timestamp: number } | null = null;
  private checkInterval = 2 * 60 * 1000; // 2 minutes
  private isChecking = false;

  private constructor() {}

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  initialize(showNotification: (data: any) => void) {
    this.showNotification = showNotification;
  }

  async checkLocationOffers(userId: string, latitude: number, longitude: number): Promise<OfferMatch[]> {
    // Throttle location checks to avoid spam
    if (this.isChecking) return [];
    
    const now = Date.now();
    if (this.lastLocationCheck) {
      const timeDiff = now - this.lastLocationCheck.timestamp;
      const distance = this.calculateDistance(
        latitude, longitude,
        this.lastLocationCheck.latitude, this.lastLocationCheck.longitude
      );
      
      // Skip if less than 2 minutes passed and moved less than 100m
      if (timeDiff < this.checkInterval && distance < 0.1) {
        return [];
      }
    }

    try {
      this.isChecking = true;
      this.lastLocationCheck = { latitude, longitude, timestamp: now };

      const data = await fetch('/api/check-location-offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, latitude, longitude })
      }).then(res => res.json()) as LocationCheckResponse;

      // Process matches and show notifications
      for (const match of data.matches) {
        this.showLocationAlert(match);
      }

      return data.matches;
    } catch (error) {
      console.error('Failed to check location offers:', error);
      return [];
    } finally {
      this.isChecking = false;
    }
  }

  private showLocationAlert(match: OfferMatch) {
    if (!this.showNotification) return;

    const distance = Math.round(match.distance * 1000); // Convert to meters
    const cardInfo = match.matchingCards[0] ? ` with ${match.matchingCards[0].cardType}` : '';

    this.showNotification({
      title: `🎯 Near ${match.merchant.name}!`,
      message: `${match.offer.discountValue} off${cardInfo} - ${distance}m away`,
      type: 'location_alert',
      offerId: match.offer.id,
      merchantId: match.merchant.id,
      distance: match.distance,
    });
  }

  async notifyNewOffer(offer: any) {
    if (!this.showNotification) return;

    this.showNotification({
      title: '🎉 New Offer Available!',
      message: `${offer.discountValue} off at ${offer.merchantName || offer.title}`,
      type: 'new_offer',
      offerId: offer.id,
    });
  }

  async notifyPriceDrop(offer: any, oldPrice: string, newPrice: string) {
    if (!this.showNotification) return;

    this.showNotification({
      title: '💰 Price Drop Alert!',
      message: `${offer.title} - was ${oldPrice}, now ${newPrice}!`,
      type: 'price_drop',
      offerId: offer.id,
    });
  }

  async notifyMerchantUpdate(merchant: any, updateType: string) {
    if (!this.showNotification) return;

    const messages = {
      'new_location': `${merchant.name} opened a new location near you!`,
      'offer_updated': `${merchant.name} updated their offers`,
      'special_promotion': `${merchant.name} has a special promotion for you!`,
    };

    this.showNotification({
      title: '🏪 Merchant Update',
      message: messages[updateType as keyof typeof messages] || `Update from ${merchant.name}`,
      type: 'merchant_update',
      merchantId: merchant.id,
    });
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in kilometers
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }

  // Simulate periodic offer updates (for demo)
  startPeriodicOfferChecks() {
    setInterval(() => {
      // Simulate random new offers
      if (Math.random() < 0.1) { // 10% chance every interval
        this.simulateNewOffer();
      }
    }, 30000); // Check every 30 seconds
  }

  private simulateNewOffer() {
    const demoOffers = [
      {
        id: `demo_${Date.now()}`,
        title: "Flash Sale - McDonald's",
        discountValue: "25% OFF",
        merchantName: "McDonald's",
      },
      {
        id: `demo_${Date.now()}`,
        title: "Limited Time - Starbucks",
        discountValue: "Buy 1 Get 1",
        merchantName: "Starbucks",
      },
      {
        id: `demo_${Date.now()}`,
        title: "Weekend Special - Pizza Hut",
        discountValue: "30% OFF",
        merchantName: "Pizza Hut",
      },
    ];

    const randomOffer = demoOffers[Math.floor(Math.random() * demoOffers.length)];
    this.notifyNewOffer(randomOffer);
  }
}

export const notificationService = NotificationService.getInstance();