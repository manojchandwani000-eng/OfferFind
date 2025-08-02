import { type Category, type Bank, type Offer, type BannerOffer, type Bookmark, type InsertCategory, type InsertBank, type InsertOffer, type InsertBannerOffer, type InsertBookmark } from "@shared/schema";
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
  
  // Banner Offers
  getBannerOffers(): Promise<BannerOffer[]>;
  
  // Bookmarks
  getBookmarks(userId?: string): Promise<Bookmark[]>;
  addBookmark(bookmark: InsertBookmark): Promise<Bookmark>;
  removeBookmark(offerId: string, userId?: string): Promise<boolean>;
  isBookmarked(offerId: string, userId?: string): Promise<boolean>;
  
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

export class MemStorage implements IStorage {
  private categories: Map<string, Category> = new Map();
  private banks: Map<string, Bank> = new Map();
  private offers: Map<string, Offer> = new Map();
  private bannerOffers: Map<string, BannerOffer> = new Map();
  private bookmarks: Map<string, Bookmark> = new Map();
  private crawledOffers: Map<string, CrawledOffer> = new Map();

  constructor() {
    this.seedData();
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
      this.offers.set(id, { ...offer, id });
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
        offerId: null as string | null,
      },
      {
        title: "💳 Premium Cards",
        subtitle: "Exclusive offers for premium cardholders",
        image: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=200",
        gradientFrom: "blue-900/80",
        gradientTo: "cyan-900/80",
        buttonText: "View Offers",
        offerId: null as string | null,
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
      ...bookmark, 
      id, 
      createdAt: new Date() 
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

export const storage = new MemStorage();
