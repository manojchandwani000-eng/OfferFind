import { 
  type Category, type Bank, type Offer, type BannerOffer, type Bookmark,
  type User, type UserCard, type Merchant, type MerchantLocation, type Notification,
  type InsertCategory, type InsertBank, type InsertOffer, type InsertBannerOffer, type InsertBookmark,
  type InsertUser, type InsertUserCard, type InsertMerchant, type InsertMerchantLocation, type InsertNotification 
} from "@shared/schema";
import { randomUUID } from "crypto";

interface CrawledOffer {
  id?: string;
  title: string;
  description: string;
  bank: string;
  card_type: string;
  discount: string;
  validity: string;
  merchant: string;
  category: string;
  image: string;
  terms: string[];
  source: string;
  crawled_at: string;
  status?: 'pending' | 'approved' | 'rejected';
}

export interface IStorage {
  // Categories
  getCategories(): Promise<Category[]>;
  getCategoryById(id: string): Promise<Category | undefined>;
  
  // Banks
  getBanks(): Promise<Bank[]>;
  getBankById(id: string): Promise<Bank | undefined>;
  
  // Offers
  getOffers(filters?: { categoryId?: string; bankId?: string; search?: string }): Promise<Offer[]>;
  getOfferById(id: string): Promise<Offer | undefined>;
  getTrendingOffers(): Promise<Offer[]>;
  getFeaturedOffers(): Promise<Offer[]>;
  getNearbyOffers(latitude: number, longitude: number, radiusKm?: number): Promise<Array<Offer & { distance: number; merchantLocation?: MerchantLocation }>>;
  
  // Banner Offers
  getBannerOffers(): Promise<BannerOffer[]>;
  
  // Bookmarks
  getBookmarks(userId?: string): Promise<Bookmark[]>;
  addBookmark(bookmark: InsertBookmark): Promise<Bookmark>;
  removeBookmark(offerId: string, userId?: string): Promise<boolean>;
  isBookmarked(offerId: string, userId?: string): Promise<boolean>;
  
  // Users & Authentication
  createUser(user: InsertUser): Promise<User>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  updateUser(id: string, user: Partial<User>): Promise<User | undefined>;
  
  // User Cards
  getUserCards(userId: string): Promise<UserCard[]>;
  addUserCard(card: InsertUserCard): Promise<UserCard>;
  removeUserCard(cardId: string): Promise<boolean>;
  
  // Merchants
  getMerchants(): Promise<Merchant[]>;
  getMerchantById(id: string): Promise<Merchant | undefined>;
  createMerchant(merchant: InsertMerchant): Promise<Merchant>;
  
  // Merchant Locations
  getMerchantLocations(merchantId?: string): Promise<MerchantLocation[]>;
  addMerchantLocation(location: InsertMerchantLocation): Promise<MerchantLocation>;
  getNearbyMerchantLocations(latitude: number, longitude: number, radiusKm?: number): Promise<Array<MerchantLocation & { distance: number }>>;
  
  // Notifications
  getNotifications(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(notificationId: string): Promise<boolean>;
  markNotificationAsSent(notificationId: string): Promise<boolean>;
  getUnreadNotifications(userId: string): Promise<Notification[]>;
  
  // Location-based offer matching
  checkLocationBasedOffers(userId: string, latitude: number, longitude: number): Promise<Array<{
    offer: Offer;
    merchant: Merchant;
    location: MerchantLocation;
    distance: number;
    matchingCards: UserCard[];
  }>>;
  
  // Admin/Crawler methods
  getCrawledOffers(): Promise<CrawledOffer[]>;
  saveCrawledOffers(offers: CrawledOffer[]): Promise<void>;
  updateCrawledOfferStatus(offerId: string, status: 'approved' | 'rejected'): Promise<void>;
  getAdminStats(): Promise<{
    total_offers: number;
    approved_offers: number;
    pending_offers: number;
    sources: Record<string, number>;
  }>;
}

import { db } from "./db";
import { eq, sql, and, desc } from "drizzle-orm";
import { 
  categories, banks, offers, bannerOffers, bookmarks, users, userCards, 
  merchants, merchantLocations, notifications 
} from "@shared/schema";

export class DatabaseStorage implements IStorage {
  // Utility function to calculate distance between two coordinates (Haversine formula)
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in kilometers
  }

  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async getCategoryById(id: string): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async getBanks(): Promise<Bank[]> {
    return await db.select().from(banks);
  }

  async getBankById(id: string): Promise<Bank | undefined> {
    const [bank] = await db.select().from(banks).where(eq(banks.id, id));
    return bank;
  }

  async getOffers(filters?: { categoryId?: string; bankId?: string; search?: string }): Promise<Offer[]> {
    let query = db.select().from(offers).where(eq(offers.status, "active"));
    
    if (filters?.categoryId) {
      query = query.where(eq(offers.categoryId, filters.categoryId));
    }
    if (filters?.bankId) {
      query = query.where(eq(offers.bankId, filters.bankId));
    }
    
    const result = await query;
    
    if (filters?.search) {
      return result.filter(offer => 
        offer.title.toLowerCase().includes(filters.search!.toLowerCase()) ||
        offer.description.toLowerCase().includes(filters.search!.toLowerCase())
      );
    }
    
    return result;
  }

  async getOfferById(id: string): Promise<Offer | undefined> {
    const [offer] = await db.select().from(offers).where(eq(offers.id, id));
    return offer;
  }

  async getTrendingOffers(): Promise<Offer[]> {
    return await db.select().from(offers)
      .where(and(eq(offers.isTrending, true), eq(offers.status, "active")));
  }

  async getFeaturedOffers(): Promise<Offer[]> {
    return await db.select().from(offers)
      .where(and(eq(offers.isFeatured, true), eq(offers.status, "active")));
  }

  async getNearbyOffers(latitude: number, longitude: number, radiusKm = 5): Promise<Array<Offer & { distance: number; merchantLocation?: MerchantLocation }>> {
    const locationBasedOffers = await db.select({
      offer: offers,
      merchant: merchants,
      location: merchantLocations
    })
    .from(offers)
    .innerJoin(merchants, eq(offers.merchantId, merchants.id))
    .innerJoin(merchantLocations, eq(merchants.id, merchantLocations.merchantId))
    .where(and(
      eq(offers.isLocationBased, true),
      eq(offers.status, "active")
    ));

    const nearbyOffers = locationBasedOffers
      .map(({ offer, location }) => {
        const distance = this.calculateDistance(
          latitude, longitude,
          parseFloat(location.latitude), parseFloat(location.longitude)
        );
        return distance <= radiusKm ? { ...offer, distance, merchantLocation: location } : null;
      })
      .filter(Boolean) as Array<Offer & { distance: number; merchantLocation: MerchantLocation }>;

    return nearbyOffers.sort((a, b) => a.distance - b.distance);
  }

  async getBannerOffers(): Promise<BannerOffer[]> {
    return await db.select().from(bannerOffers);
  }

  async getBookmarks(userId = "default_user"): Promise<Bookmark[]> {
    return await db.select().from(bookmarks).where(eq(bookmarks.userId, userId));
  }

  async addBookmark(bookmark: InsertBookmark): Promise<Bookmark> {
    const [newBookmark] = await db.insert(bookmarks).values(bookmark).returning();
    return newBookmark;
  }

  async removeBookmark(offerId: string, userId = "default_user"): Promise<boolean> {
    const result = await db.delete(bookmarks)
      .where(and(eq(bookmarks.offerId, offerId), eq(bookmarks.userId, userId)));
    return result.rowCount > 0;
  }

  async isBookmarked(offerId: string, userId = "default_user"): Promise<boolean> {
    const [bookmark] = await db.select().from(bookmarks)
      .where(and(eq(bookmarks.offerId, offerId), eq(bookmarks.userId, userId)));
    return !!bookmark;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User | undefined> {
    const [updatedUser] = await db.update(users)
      .set(userData)
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async getUserCards(userId: string): Promise<UserCard[]> {
    return await db.select().from(userCards)
      .where(and(eq(userCards.userId, userId), eq(userCards.isActive, true)));
  }

  async addUserCard(card: InsertUserCard): Promise<UserCard> {
    const [newCard] = await db.insert(userCards).values(card).returning();
    return newCard;
  }

  async removeUserCard(cardId: string): Promise<boolean> {
    const result = await db.update(userCards)
      .set({ isActive: false })
      .where(eq(userCards.id, cardId));
    return result.rowCount > 0;
  }

  async getMerchants(): Promise<Merchant[]> {
    return await db.select().from(merchants).where(eq(merchants.isActive, true));
  }

  async getMerchantById(id: string): Promise<Merchant | undefined> {
    const [merchant] = await db.select().from(merchants).where(eq(merchants.id, id));
    return merchant;
  }

  async createMerchant(merchant: InsertMerchant): Promise<Merchant> {
    const [newMerchant] = await db.insert(merchants).values(merchant).returning();
    return newMerchant;
  }

  async getMerchantLocations(merchantId?: string): Promise<MerchantLocation[]> {
    let query = db.select().from(merchantLocations).where(eq(merchantLocations.isActive, true));
    
    if (merchantId) {
      query = query.where(eq(merchantLocations.merchantId, merchantId));
    }
    
    return await query;
  }

  async addMerchantLocation(location: InsertMerchantLocation): Promise<MerchantLocation> {
    const [newLocation] = await db.insert(merchantLocations).values(location).returning();
    return newLocation;
  }

  async getNearbyMerchantLocations(latitude: number, longitude: number, radiusKm = 5): Promise<Array<MerchantLocation & { distance: number }>> {
    const locations = await db.select().from(merchantLocations)
      .where(eq(merchantLocations.isActive, true));

    const nearbyLocations = locations
      .map(location => {
        const distance = this.calculateDistance(
          latitude, longitude,
          parseFloat(location.latitude), parseFloat(location.longitude)
        );
        return distance <= radiusKm ? { ...location, distance } : null;
      })
      .filter(Boolean) as Array<MerchantLocation & { distance: number }>;

    return nearbyLocations.sort((a, b) => a.distance - b.distance);
  }

  async getNotifications(userId: string): Promise<Notification[]> {
    return await db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.triggeredAt));
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async markNotificationAsRead(notificationId: string): Promise<boolean> {
    const result = await db.update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, notificationId));
    return result.rowCount > 0;
  }

  async markNotificationAsSent(notificationId: string): Promise<boolean> {
    const result = await db.update(notifications)
      .set({ isSent: true, sentAt: new Date() })
      .where(eq(notifications.id, notificationId));
    return result.rowCount > 0;
  }

  async getUnreadNotifications(userId: string): Promise<Notification[]> {
    return await db.select().from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)))
      .orderBy(desc(notifications.triggeredAt));
  }

  async checkLocationBasedOffers(userId: string, latitude: number, longitude: number): Promise<Array<{
    offer: Offer;
    merchant: Merchant;
    location: MerchantLocation;
    distance: number;
    matchingCards: UserCard[];
  }>> {
    // Get user's cards
    const userCardsList = await this.getUserCards(userId);
    
    // Get location-based offers near user
    const nearbyOffers = await this.getNearbyOffers(latitude, longitude, 1); // 1km radius for notifications
    
    const results = [];
    
    for (const offerWithLocation of nearbyOffers) {
      const offer = offerWithLocation;
      
      if (!offer.merchantId) continue;
      
      const merchant = await this.getMerchantById(offer.merchantId);
      if (!merchant) continue;
      
      // Check if user has matching cards for this offer
      const matchingCards = userCardsList.filter(card => 
        card.bankId === offer.bankId && 
        card.cardType === offer.cardType
      );
      
      if (matchingCards.length > 0) {
        results.push({
          offer,
          merchant,
          location: offer.merchantLocation!,
          distance: offer.distance,
          matchingCards
        });
      }
    }
    
    return results;
  }

  async getCrawledOffers(): Promise<CrawledOffer[]> {
    // This would be stored in a separate table in a real implementation
    // For now, return empty array
    return [];
  }

  async saveCrawledOffers(offers: CrawledOffer[]): Promise<void> {
    // Implementation for saving crawled offers
    console.log(`Saving ${offers.length} crawled offers`);
  }

  async updateCrawledOfferStatus(offerId: string, status: 'approved' | 'rejected'): Promise<void> {
    // Implementation for updating crawled offer status
    console.log(`Updating offer ${offerId} status to ${status}`);
  }

  async getAdminStats(): Promise<{
    total_offers: number;
    approved_offers: number;
    pending_offers: number;
    sources: Record<string, number>;
  }> {
    const totalOffers = await db.select({ count: sql<number>`count(*)` }).from(offers);
    const activeOffers = await db.select({ count: sql<number>`count(*)` }).from(offers)
      .where(eq(offers.status, "active"));
    
    return {
      total_offers: totalOffers[0].count,
      approved_offers: activeOffers[0].count,
      pending_offers: 0,
      sources: {}
    };
  }
}

export class MemStorage implements IStorage {
  private categories: Map<string, Category> = new Map();
  private banks: Map<string, Bank> = new Map();
  private offers: Map<string, Offer> = new Map();
  private bannerOffers: Map<string, BannerOffer> = new Map();
  private bookmarks: Map<string, Bookmark> = new Map();
  private crawledOffers: Map<string, CrawledOffer> = new Map();
  private users: Map<string, User> = new Map();
  private userCards: Map<string, UserCard> = new Map();
  private merchants: Map<string, Merchant> = new Map();
  private merchantLocations: Map<string, MerchantLocation> = new Map();
  private notifications: Map<string, Notification> = new Map();

  constructor() {
    this.seedData();
  }

  // Utility function to calculate distance between two coordinates (Haversine formula)
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in kilometers
  }

  private seedData() {
    // Seed Categories
    const categoriesData: InsertCategory[] = [
      { name: "Food", icon: "fas fa-utensils", color: "from-red-500 to-red-600" },
      { name: "Travel", icon: "fas fa-plane", color: "from-blue-500 to-blue-600" },
      { name: "Shopping", icon: "fas fa-shopping-bag", color: "from-purple-500 to-purple-600" },
      { name: "Recharge", icon: "fas fa-mobile-alt", color: "from-green-500 to-green-600" },
      { name: "Fuel", icon: "fas fa-gas-pump", color: "from-yellow-500 to-yellow-600" },
      { name: "Entertainment", icon: "fas fa-film", color: "from-pink-500 to-pink-600" },
    ];

    categoriesData.forEach(cat => {
      const id = randomUUID();
      this.categories.set(id, { ...cat, id });
    });

    // Seed Banks
    const banksData: InsertBank[] = [
      { name: "HDFC Bank", logo: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=25" },
      { name: "ICICI Bank", logo: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=25" },
      { name: "SBI Bank", logo: "https://images.unsplash.com/photo-1611224923853-80b023f02d71?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=25" },
      { name: "Axis Bank", logo: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=25" },
    ];

    banksData.forEach(bank => {
      const id = randomUUID();
      this.banks.set(id, { ...bank, id });
    });

    // Get category and bank IDs for offers
    const categoryIds = Array.from(this.categories.keys());
    const bankIds = Array.from(this.banks.keys());

    // Seed Offers
    const offersData: InsertOffer[] = [
      {
        title: "Domino's Pizza",
        description: "Get 50% off on orders above ₹299 with HDFC Credit Cards",
        fullDescription: "Get 50% off on all pizzas when you order above ₹299 using your HDFC Credit Card. Valid for both online and in-store purchases.",
        bankId: bankIds[0], // HDFC
        categoryId: categoryIds[0], // Food
        cardType: "Credit Card",
        discountType: "percentage",
        discountValue: "50% OFF",
        minOrderValue: 299 as number | null,
        maxDiscount: 200,
        validUntil: "Dec 31, 2024",
        image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
        termsAndConditions: [
          "Minimum order value: ₹299",
          "Maximum discount: ₹200",
          "Valid once per customer per month",
          "Cannot be combined with other offers",
          "Applicable on HDFC Credit Cards only"
        ],
        isTrending: true,
        isFeatured: true,
      },
      {
        title: "MakeMyTrip",
        description: "Flat ₹2000 off on domestic flights with ICICI Debit Cards",
        fullDescription: "Get flat ₹2000 off on domestic flight bookings when you pay using ICICI Debit Cards. Valid on all domestic routes.",
        bankId: bankIds[1], // ICICI
        categoryId: categoryIds[1], // Travel
        cardType: "Debit Card",
        discountType: "flat",
        discountValue: "₹2000 OFF",
        minOrderValue: 5000 as number | null,
        maxDiscount: 2000,
        validUntil: "Jan 15, 2025",
        image: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
        termsAndConditions: [
          "Minimum booking value: ₹5000",
          "Maximum discount: ₹2000",
          "Valid on domestic flights only",
          "One time use per customer",
          "Applicable on ICICI Debit Cards only"
        ],
        isTrending: true,
        isFeatured: false,
      },
      {
        title: "Amazon",
        description: "10% cashback up to ₹500 on shopping with SBI Cards",
        fullDescription: "Get 10% cashback up to ₹500 on all shopping transactions when you use SBI Credit or Debit Cards on Amazon.",
        bankId: bankIds[2], // SBI
        categoryId: categoryIds[2], // Shopping
        cardType: "UPI",
        discountType: "cashback",
        discountValue: "10% CB",
        minOrderValue: 1000 as number | null,
        maxDiscount: 500,
        validUntil: "Dec 25, 2024",
        image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
        termsAndConditions: [
          "Minimum order value: ₹1000",
          "Maximum cashback: ₹500",
          "Valid twice per customer per month",
          "Cashback credited within 7 days",
          "Applicable on SBI Cards only"
        ],
        isTrending: true,
        isFeatured: false,
      },
      {
        title: "Paytm Recharge",
        description: "Get 20% cashback on mobile recharges with Axis Bank",
        fullDescription: "Get 20% instant cashback on mobile and DTH recharges using Axis Bank Credit Cards via Paytm.",
        bankId: bankIds[3], // Axis
        categoryId: categoryIds[3], // Recharge
        cardType: "Credit Card",
        discountType: "cashback",
        discountValue: "20% CB",
        minOrderValue: 100 as number | null,
        maxDiscount: 50,
        validUntil: "Jan 31, 2025",
        image: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
        termsAndConditions: [
          "Minimum recharge value: ₹100",
          "Maximum cashback: ₹50",
          "Valid 5 times per month",
          "Instant cashback to Paytm wallet",
          "Applicable on Axis Credit Cards only"
        ],
        isTrending: false,
        isFeatured: false,
      },
    ];

    offersData.forEach(offer => {
      const id = randomUUID();
      this.offers.set(id, { 
        ...offer, 
        id,
        createdAt: new Date(),
        merchantId: null,
        isLocationBased: false,
        sourceUrl: null,
        crawledAt: null,
        status: "active"
      });
    });

    // Seed Merchants with location data
    const merchantsData: Array<InsertMerchant & { id?: string }> = [
      {
        name: "Domino's Pizza",
        category: "Food",
        logo: "https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100",
        website: "https://dominos.co.in",
      },
      {
        name: "McDonald's",
        category: "Food", 
        logo: "https://images.unsplash.com/photo-1551782450-17144efb9c50?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100",
        website: "https://mcdonalds.co.in",
      },
      {
        name: "Reliance Digital",
        category: "Shopping",
        logo: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100",
        website: "https://reliancedigital.in",
      },
    ];

    const merchantIds: Record<string, string> = {};
    merchantsData.forEach((merchant, index) => {
      const id = randomUUID();
      merchantIds[merchant.name] = id;
      this.merchants.set(id, { 
        ...merchant, 
        id,
        createdAt: new Date(),
        isActive: true
      });
    });

    // Seed Merchant Locations (Mumbai locations for demo)
    const locationData: Array<InsertMerchantLocation & { merchantName: string }> = [
      {
        merchantName: "Domino's Pizza",
        name: "Domino's Bandra West",
        address: "Shop 15, Linking Road, Bandra West, Mumbai",
        latitude: 19.0544,
        longitude: 72.8294,
        city: "Mumbai",
        state: "Maharashtra", 
        pincode: "400050",
      },
      {
        merchantName: "Domino's Pizza",
        name: "Domino's Andheri East",
        address: "Chakala Industrial Estate, Andheri East, Mumbai",
        latitude: 19.1136,
        longitude: 72.8697,
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400099",
      },
      {
        merchantName: "McDonald's",
        name: "McDonald's Phoenix Mills",
        address: "Phoenix Mills, Lower Parel, Mumbai",
        latitude: 19.0176,
        longitude: 72.8378,
        city: "Mumbai", 
        state: "Maharashtra",
        pincode: "400013",
      },
      {
        merchantName: "Reliance Digital",
        name: "Reliance Digital R-City Mall",
        address: "R-City Mall, Ghatkopar West, Mumbai",
        latitude: 19.0896,
        longitude: 72.9081,
        city: "Mumbai",
        state: "Maharashtra", 
        pincode: "400086",
      },
    ];

    locationData.forEach(location => {
      const id = randomUUID();
      const merchantId = merchantIds[location.merchantName];
      if (merchantId) {
        this.merchantLocations.set(id, {
          id,
          merchantId,
          name: location.name,
          address: location.address,
          latitude: location.latitude.toString(),
          longitude: location.longitude.toString(),
          city: location.city,
          state: location.state,
          pincode: location.pincode,
          isActive: true,
          createdAt: new Date(),
        });
      }
    });

    // Update some offers to be location-based
    const locationBasedOffers = Array.from(this.offers.values()).slice(0, 2);
    locationBasedOffers.forEach((offer, index) => {
      const merchantName = index === 0 ? "Domino's Pizza" : "McDonald's";
      const merchantId = merchantIds[merchantName];
      if (merchantId) {
        this.offers.set(offer.id, {
          ...offer,
          merchantId,
          isLocationBased: true,
        });
      }
    });

    // Seed Banner Offers
    const bannerOffersData: InsertBannerOffer[] = [
      {
        title: "🎉 Festival Special",
        subtitle: "Up to 50% cashback on all categories",
        image: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=200",
        gradientFrom: "purple-900/80",
        gradientTo: "pink-900/80",
        buttonText: "Explore Now",
        offerId: null,
      },
      {
        title: "💳 Premium Cards",
        subtitle: "Exclusive offers for premium cardholders",
        image: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=200",
        gradientFrom: "blue-900/80",
        gradientTo: "cyan-900/80",
        buttonText: "View Offers",
        offerId: null,
      },
    ];

    bannerOffersData.forEach(banner => {
      const id = randomUUID();
      this.bannerOffers.set(id, { ...banner, id });
    });
  }

  async getCategories(): Promise<Category[]> {
    return Array.from(this.categories.values());
  }

  async getCategoryById(id: string): Promise<Category | undefined> {
    return this.categories.get(id);
  }

  async getBanks(): Promise<Bank[]> {
    return Array.from(this.banks.values());
  }

  async getBankById(id: string): Promise<Bank | undefined> {
    return this.banks.get(id);
  }

  async getOffers(filters?: { categoryId?: string; bankId?: string; search?: string }): Promise<Offer[]> {
    let offers = Array.from(this.offers.values());

    if (filters?.categoryId) {
      offers = offers.filter(offer => offer.categoryId === filters.categoryId);
    }

    if (filters?.bankId) {
      offers = offers.filter(offer => offer.bankId === filters.bankId);
    }

    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      offers = offers.filter(offer => 
        offer.title.toLowerCase().includes(searchLower) ||
        offer.description.toLowerCase().includes(searchLower)
      );
    }

    return offers;
  }

  async getOfferById(id: string): Promise<Offer | undefined> {
    return this.offers.get(id);
  }

  async getTrendingOffers(): Promise<Offer[]> {
    return Array.from(this.offers.values()).filter(offer => offer.isTrending);
  }

  async getFeaturedOffers(): Promise<Offer[]> {
    return Array.from(this.offers.values()).filter(offer => offer.isFeatured);
  }

  async getBannerOffers(): Promise<BannerOffer[]> {
    return Array.from(this.bannerOffers.values());
  }

  async getBookmarks(userId = "default_user"): Promise<Bookmark[]> {
    return Array.from(this.bookmarks.values()).filter(bookmark => bookmark.userId === userId);
  }

  async addBookmark(bookmark: InsertBookmark): Promise<Bookmark> {
    const id = randomUUID();
    const newBookmark: Bookmark = {
      id,
      offerId: bookmark.offerId,
      userId: bookmark.userId || "default_user",
      createdAt: new Date(),
    };
    this.bookmarks.set(id, newBookmark);
    return newBookmark;
  }

  async removeBookmark(offerId: string, userId = "default_user"): Promise<boolean> {
    const bookmark = Array.from(this.bookmarks.values()).find(
      b => b.offerId === offerId && b.userId === userId
    );
    if (bookmark) {
      this.bookmarks.delete(bookmark.id);
      return true;
    }
    return false;
  }

  async isBookmarked(offerId: string, userId = "default_user"): Promise<boolean> {
    return Array.from(this.bookmarks.values()).some(
      bookmark => bookmark.offerId === offerId && bookmark.userId === userId
    );
  }

  // Location-based offers
  async getNearbyOffers(latitude: number, longitude: number, radiusKm = 5): Promise<Array<Offer & { distance: number; merchantLocation?: MerchantLocation }>> {
    const nearbyOffers: Array<Offer & { distance: number; merchantLocation?: MerchantLocation }> = [];
    
    const offers = Array.from(this.offers.values()).filter(offer => offer.isLocationBased && offer.merchantId);
    
    for (const offer of offers) {
      const merchantLocations = Array.from(this.merchantLocations.values())
        .filter(loc => loc.merchantId === offer.merchantId && loc.isActive);
      
      for (const location of merchantLocations) {
        const distance = this.calculateDistance(
          latitude,
          longitude,
          parseFloat(location.latitude),
          parseFloat(location.longitude)
        );
        
        if (distance <= radiusKm) {
          nearbyOffers.push({
            ...offer,
            distance,
            merchantLocation: location
          });
        }
      }
    }
    
    return nearbyOffers.sort((a, b) => a.distance - b.distance);
  }

  // Users & Authentication
  async createUser(user: InsertUser): Promise<User> {
    const id = randomUUID();
    const newUser: User = {
      ...user,
      id,
      createdAt: new Date(),
    };
    this.users.set(id, newUser);
    return newUser;
  }

  async getUserById(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async updateUser(id: string, user: Partial<User>): Promise<User | undefined> {
    const existingUser = this.users.get(id);
    if (existingUser) {
      const updatedUser = { ...existingUser, ...user };
      this.users.set(id, updatedUser);
      return updatedUser;
    }
    return undefined;
  }

  // User Cards
  async getUserCards(userId: string): Promise<UserCard[]> {
    return Array.from(this.userCards.values()).filter(card => card.userId === userId && card.isActive);
  }

  async addUserCard(card: InsertUserCard): Promise<UserCard> {
    const id = randomUUID();
    const newCard: UserCard = {
      ...card,
      id,
      createdAt: new Date(),
    };
    this.userCards.set(id, newCard);
    return newCard;
  }

  async removeUserCard(cardId: string): Promise<boolean> {
    const card = this.userCards.get(cardId);
    if (card) {
      this.userCards.set(cardId, { ...card, isActive: false });
      return true;
    }
    return false;
  }

  // Merchants
  async getMerchants(): Promise<Merchant[]> {
    return Array.from(this.merchants.values()).filter(merchant => merchant.isActive);
  }

  async getMerchantById(id: string): Promise<Merchant | undefined> {
    return this.merchants.get(id);
  }

  async createMerchant(merchant: InsertMerchant): Promise<Merchant> {
    const id = randomUUID();
    const newMerchant: Merchant = {
      ...merchant,
      id,
      createdAt: new Date(),
    };
    this.merchants.set(id, newMerchant);
    return newMerchant;
  }

  // Merchant Locations
  async getMerchantLocations(merchantId?: string): Promise<MerchantLocation[]> {
    const locations = Array.from(this.merchantLocations.values()).filter(loc => loc.isActive);
    return merchantId ? locations.filter(loc => loc.merchantId === merchantId) : locations;
  }

  async addMerchantLocation(location: InsertMerchantLocation): Promise<MerchantLocation> {
    const id = randomUUID();
    const newLocation: MerchantLocation = {
      ...location,
      id,
      createdAt: new Date(),
    };
    this.merchantLocations.set(id, newLocation);
    return newLocation;
  }

  async getNearbyMerchantLocations(latitude: number, longitude: number, radiusKm = 5): Promise<Array<MerchantLocation & { distance: number }>> {
    const nearbyLocations: Array<MerchantLocation & { distance: number }> = [];
    
    const locations = Array.from(this.merchantLocations.values()).filter(loc => loc.isActive);
    
    for (const location of locations) {
      const distance = this.calculateDistance(
        latitude,
        longitude,
        parseFloat(location.latitude),
        parseFloat(location.longitude)
      );
      
      if (distance <= radiusKm) {
        nearbyLocations.push({
          ...location,
          distance
        });
      }
    }
    
    return nearbyLocations.sort((a, b) => a.distance - b.distance);
  }

  // Notifications
  async getNotifications(userId: string): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .filter(notification => notification.userId === userId)
      .sort((a, b) => b.triggeredAt.getTime() - a.triggeredAt.getTime());
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const id = randomUUID();
    const newNotification: Notification = {
      ...notification,
      id,
      triggeredAt: new Date(),
    };
    this.notifications.set(id, newNotification);
    return newNotification;
  }

  async markNotificationAsRead(notificationId: string): Promise<boolean> {
    const notification = this.notifications.get(notificationId);
    if (notification) {
      this.notifications.set(notificationId, { ...notification, isRead: true });
      return true;
    }
    return false;
  }

  async markNotificationAsSent(notificationId: string): Promise<boolean> {
    const notification = this.notifications.get(notificationId);
    if (notification) {
      this.notifications.set(notificationId, { ...notification, isSent: true, sentAt: new Date() });
      return true;
    }
    return false;
  }

  async getUnreadNotifications(userId: string): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .filter(notification => notification.userId === userId && !notification.isRead)
      .sort((a, b) => b.triggeredAt.getTime() - a.triggeredAt.getTime());
  }

  // Location-based offer matching (Core feature for Domino's-style notifications)
  async checkLocationBasedOffers(userId: string, latitude: number, longitude: number): Promise<Array<{
    offer: Offer;
    merchant: Merchant;
    location: MerchantLocation;
    distance: number;
    matchingCards: UserCard[];
  }>> {
    const userCards = await this.getUserCards(userId);
    const nearbyOffers = await this.getNearbyOffers(latitude, longitude, 1); // 1km radius
    
    const matches: Array<{
      offer: Offer;
      merchant: Merchant;  
      location: MerchantLocation;
      distance: number;
      matchingCards: UserCard[];
    }> = [];
    
    for (const nearbyOffer of nearbyOffers) {
      if (nearbyOffer.merchantLocation && nearbyOffer.merchantId) {
        const merchant = await this.getMerchantById(nearbyOffer.merchantId);
        if (merchant) {
          // Find matching user cards for this offer
          const matchingCards = userCards.filter(card => {
            return card.bankId === nearbyOffer.bankId && 
                   (nearbyOffer.cardType === "Credit Card" ? card.cardType === "Credit Card" :
                    nearbyOffer.cardType === "Debit Card" ? card.cardType === "Debit Card" : 
                    true); // UPI works with any card
          });
          
          if (matchingCards.length > 0) {
            matches.push({
              offer: nearbyOffer,
              merchant,
              location: nearbyOffer.merchantLocation,
              distance: nearbyOffer.distance,
              matchingCards
            });
          }
        }
      }
    }
    
    return matches;
  }

  // Admin/Crawler methods
  async getCrawledOffers(): Promise<CrawledOffer[]> {
    return Array.from(this.crawledOffers.values());
  }

  async saveCrawledOffers(offers: CrawledOffer[]): Promise<void> {
    offers.forEach((offer, index) => {
      const id = offer.id || `crawled_${Date.now()}_${index}`;
      this.crawledOffers.set(id, { ...offer, id, status: offer.status || 'pending' });
    });
  }

  async updateCrawledOfferStatus(offerId: string, status: 'approved' | 'rejected'): Promise<void> {
    const offer = this.crawledOffers.get(offerId);
    if (offer) {
      offer.status = status;
      this.crawledOffers.set(offerId, offer);
    }
  }

  async getAdminStats(): Promise<{
    total_offers: number;
    approved_offers: number;
    pending_offers: number;
    sources: Record<string, number>;
  }> {
    const crawledOffers = Array.from(this.crawledOffers.values());
    const sources: Record<string, number> = {};
    
    crawledOffers.forEach(offer => {
      sources[offer.source] = (sources[offer.source] || 0) + 1;
    });

    return {
      total_offers: crawledOffers.length,
      approved_offers: crawledOffers.filter(o => o.status === 'approved').length,
      pending_offers: crawledOffers.filter(o => o.status === 'pending').length,
      sources,
    };
  }
}

export const storage = new DatabaseStorage();
