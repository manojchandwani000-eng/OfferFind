import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookmarkSchema, insertUserSchema, insertUserCardSchema, insertNotificationSchema } from "@shared/schema";
import { authenticateToken, requireAdmin, requireMerchant, AuthRequest } from "./auth";
import authRoutes from "./auth-routes";
import { crawlAndUpdateOffers } from "../crawler/run_crawler";
import { notificationService } from "./notification-service";
import multer from "multer";
import fs from "fs/promises";
import path from "path";

const upload = multer({ dest: "uploads/" });

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.use("/api/auth", authRoutes);

  // Notification routes
  app.post("/api/notifications/subscribe", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { subscription, endpoint, keys } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ message: "User not found" });
      }

      // Store push subscription in user preferences
      const user = await storage.getUserById(userId);
      if (user) {
        const updatedPreferences = {
          ...user.preferences,
          pushSubscription: {
            endpoint,
            keys,
            subscriptionData: subscription
          }
        };

        await storage.updateUserPreferences(userId, updatedPreferences);
      }

      res.json({ success: true, message: "Push notification subscription saved" });
    } catch (error) {
      console.error("Error saving push subscription:", error);
      res.status(500).json({ message: "Failed to save push subscription" });
    }
  });

  app.post("/api/notifications/unsubscribe", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ message: "User not found" });
      }

      // Remove push subscription from user preferences
      const user = await storage.getUserById(userId);
      if (user && user.preferences) {
        const updatedPreferences = {
          ...user.preferences,
          pushSubscription: null
        };

        await storage.updateUserPreferences(userId, updatedPreferences);
      }

      res.json({ success: true, message: "Push notification subscription removed" });
    } catch (error) {
      console.error("Error removing push subscription:", error);
      res.status(500).json({ message: "Failed to remove push subscription" });
    }
  });

  app.post("/api/notifications/test", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.id;
      const { title, message, type } = req.body;

      if (!userId) {
        return res.status(401).json({ message: "User not found" });
      }

      // Send test notification using notification service
      const result = await notificationService.sendTestNotification({
        userId,
        title: title || "🎯 Test Notification",
        message: message || "This is a test notification from BADAoffer!",
        type: type || "system"
      });

      res.json({ 
        success: result, 
        message: result ? "Test notification sent" : "Failed to send test notification" 
      });
    } catch (error) {
      console.error("Error sending test notification:", error);
      res.status(500).json({ message: "Failed to send test notification" });
    }
  });

  app.post("/api/check-location-offers", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.id;
      const { latitude, longitude } = req.body;

      if (!userId || !latitude || !longitude) {
        return res.status(400).json({ message: "Missing required data" });
      }

      // Check for nearby offers and send notifications
      await notificationService.checkLocationBasedOffers({
        userId,
        userLat: parseFloat(latitude),
        userLng: parseFloat(longitude),
        maxDistance: 1000 // 1km radius
      });

      res.json({ success: true, message: "Location checked for offers" });
    } catch (error) {   
      console.error("Error checking location offers:", error);
      res.status(500).json({ message: "Failed to check location offers" });
    }
  });
  // Categories
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Banks
  app.get("/api/banks", async (req, res) => {
    try {
      const banks = await storage.getBanks();
      res.json(banks);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch banks" });
    }
  });

  // Offers
  app.get("/api/offers", async (req, res) => {
    try {
      const { categoryId, bankId, search } = req.query;
      const offers = await storage.getOffers({
        categoryId: categoryId as string,
        bankId: bankId as string,
        search: search as string,
      });
      res.json(offers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch offers" });
    }
  });

  app.get("/api/offers/:id", async (req, res) => {
    try {
      const offer = await storage.getOfferById(req.params.id);
      if (!offer) {
        return res.status(404).json({ message: "Offer not found" });
      }
      res.json(offer);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch offer" });
    }
  });

  app.get("/api/offers/trending", async (req, res) => {
    try {
      const offers = await storage.getTrendingOffers();
      res.json(offers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch trending offers" });
    }
  });

  // Banner offers
  app.get("/api/banner-offers", async (req, res) => {
    try {
      const bannerOffers = await storage.getBannerOffers();
      res.json(bannerOffers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch banner offers" });
    }
  });

  // Bookmarks
  app.get("/api/bookmarks", async (req, res) => {
    try {
      const bookmarks = await storage.getBookmarks();
      res.json(bookmarks);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch bookmarks" });
    }
  });

  app.post("/api/bookmarks", async (req, res) => {
    try {
      const validatedData = insertBookmarkSchema.parse(req.body);
      const bookmark = await storage.addBookmark(validatedData);
      res.status(201).json(bookmark);
    } catch (error) {
      res.status(400).json({ message: "Invalid bookmark data" });
    }
  });

  app.delete("/api/bookmarks/:offerId", async (req, res) => {
    try {
      const success = await storage.removeBookmark(req.params.offerId);
      if (success) {
        res.json({ message: "Bookmark removed" });
      } else {
        res.status(404).json({ message: "Bookmark not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to remove bookmark" });
    }
  });

  app.get("/api/bookmarks/:offerId/status", async (req, res) => {
    try {
      const isBookmarked = await storage.isBookmarked(req.params.offerId);
      res.json({ isBookmarked });
    } catch (error) {
      res.status(500).json({ message: "Failed to check bookmark status" });
    }
  });

  // Admin routes for crawler management
  app.get("/api/admin/crawled-offers", async (req, res) => {
    try {
      const crawledOffers = await storage.getCrawledOffers();
      res.json(crawledOffers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch crawled offers" });
    }
  });

  app.get("/api/admin/stats", async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  app.post("/api/admin/upload-crawler-data", upload.single("crawler_data"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const fileContent = await fs.readFile(req.file.path, "utf-8");
      const crawlerData = JSON.parse(fileContent);
      
      await storage.saveCrawledOffers(crawlerData);
      
      // Clean up uploaded file
      await fs.unlink(req.file.path);
      
      res.json({ message: "Crawler data uploaded successfully", count: crawlerData.length });
    } catch (error) {
      res.status(500).json({ message: "Failed to upload crawler data" });
    }
  });

  app.post("/api/admin/run-crawler", async (req, res) => {
    try {
      // In a real app, this would trigger the crawler script
      // For now, we'll simulate it with demo data
      const demoData = [
        {
          title: "Live Crawler: HDFC Flipkart Offer",
          description: "Get 15% instant discount on HDFC Bank Credit Cards",
          bank: "HDFC Bank",
          card_type: "Credit Card",
          discount: "15% OFF",
          validity: "Till 31st Jan 2025",
          merchant: "Flipkart",
          category: "Shopping",
          image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
          terms: ["Minimum purchase ₹2,000", "Maximum discount ₹500", "Valid once per customer"],
          source: "live-crawler",
          crawled_at: new Date().toISOString(),
          status: "pending" as const
        }
      ];
      
      await storage.saveCrawledOffers(demoData);
      res.json({ message: "Crawler started successfully", count: demoData.length });
    } catch (error) {
      res.status(500).json({ message: "Failed to run crawler" });
    }
  });

  app.post("/api/admin/offers/:offerId/:action", async (req, res) => {
    try {
      const { offerId, action } = req.params;
      
      if (action !== "approve" && action !== "reject") {
        return res.status(400).json({ message: "Invalid action" });
      }
      
      await storage.updateCrawledOfferStatus(offerId, action === "approve" ? "approved" : "rejected");
      res.json({ message: `Offer ${action}d successfully` });
    } catch (error) {
      res.status(500).json({ message: `Failed to ${req.params.action} offer` });
    }
  });

  // Location-based API routes for real-time notifications
  app.get("/api/nearby-offers", async (req, res) => {
    try {
      const { latitude, longitude, radius } = req.query;
      if (!latitude || !longitude) {
        return res.status(400).json({ message: "Latitude and longitude are required" });
      }
      
      const nearbyOffers = await storage.getNearbyOffers(
        parseFloat(latitude as string),
        parseFloat(longitude as string),
        radius ? parseFloat(radius as string) : 5
      );
      res.json(nearbyOffers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch nearby offers" });
    }
  });

  app.get("/api/nearby-merchants", async (req, res) => {
    try {
      const { latitude, longitude, radius } = req.query;
      if (!latitude || !longitude) {
        return res.status(400).json({ message: "Latitude and longitude are required" });
      }
      
      const nearbyMerchants = await storage.getNearbyMerchantLocations(
        parseFloat(latitude as string),
        parseFloat(longitude as string),
        radius ? parseFloat(radius as string) : 5
      );
      res.json(nearbyMerchants);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch nearby merchants" });
    }
  });

  // Location-based offer matching (Core notification engine)
  app.post("/api/check-location-offers", async (req, res) => {
    try {
      const { userId, latitude, longitude } = req.body;
      if (!userId || !latitude || !longitude) {
        return res.status(400).json({ message: "userId, latitude, and longitude are required" });
      }
      
      const matches = await storage.checkLocationBasedOffers(userId, latitude, longitude);
      
      // Create notifications for matched offers
      for (const match of matches) {
        await storage.createNotification({
          userId,
          offerId: match.offer.id,
          merchantLocationId: match.location.id,
          type: "location_based",
          title: `Near ${match.merchant.name}!`,
          message: `${match.offer.discountValue} off with your ${match.matchingCards[0]?.cardType || 'card'} - ${Math.round(match.distance * 1000)}m away`,
          isRead: false,
          isSent: false,
        });
      }
      
      res.json({ matches, notifications_created: matches.length });
    } catch (error) {
      res.status(500).json({ message: "Failed to check location offers" });
    }
  });

  // User management routes
  app.post("/api/users", async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(validatedData);
      res.status(201).json(user);
    } catch (error) {
      res.status(400).json({ message: "Invalid user data" });
    }
  });

  app.get("/api/users/:userId/cards", async (req, res) => {
    try {
      const cards = await storage.getUserCards(req.params.userId);
      res.json(cards);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user cards" });
    }
  });

  app.post("/api/users/:userId/cards", async (req, res) => {
    try {
      const validatedData = insertUserCardSchema.parse({
        ...req.body,
        userId: req.params.userId
      });
      const card = await storage.addUserCard(validatedData);
      res.status(201).json(card);
    } catch (error) {
      res.status(400).json({ message: "Invalid card data" });
    }
  });

  app.delete("/api/users/:userId/cards/:cardId", async (req, res) => {
    try {
      const success = await storage.removeUserCard(req.params.cardId);
      if (success) {
        res.json({ message: "Card removed successfully" });
      } else {
        res.status(404).json({ message: "Card not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to remove card" });
    }
  });

  // Real-time offer matching for personalized bank offers
  app.post("/api/users/:userId/matched-offers", async (req, res) => {
    try {
      const { latitude, longitude, merchantId, offerId } = req.body;
      const userId = req.params.userId;
      
      // Get user's cards for personalized matching
      const userCards = await storage.getUserCards(userId);
      
      let relevantOffers = [];
      
      if (offerId) {
        // Check specific offer for user's cards
        const offer = await storage.getOfferById(offerId);
        if (offer) {
          const matchingCards = userCards.filter(card => 
            card.bankId === offer.bankId && 
            (offer.cardType === card.cardType || offer.cardType === "UPI")
          );
          
          if (matchingCards.length > 0) {
            relevantOffers.push({
              offer,
              matchingCards,
              compatibility: "perfect"
            });
          }
        }
      } else if (latitude && longitude) {
        // Location-based matching
        const nearbyOffers = await storage.getNearbyOffers(
          parseFloat(latitude), parseFloat(longitude), 5
        );
        
        for (const offer of nearbyOffers) {
          const matchingCards = userCards.filter(card => 
            card.bankId === offer.bankId && 
            (offer.cardType === card.cardType || offer.cardType === "UPI")
          );
          
          if (matchingCards.length > 0) {
            relevantOffers.push({
              offer,
              matchingCards,
              distance: offer.distance,
              compatibility: matchingCards.some(c => c.cardType === offer.cardType) ? "perfect" : "compatible"
            });
          }
        }
      } else {
        // Get all relevant offers for user's cards
        const allOffers = await storage.getOffers();
        
        for (const offer of allOffers) {
          const matchingCards = userCards.filter(card => 
            card.bankId === offer.bankId && 
            (offer.cardType === card.cardType || offer.cardType === "UPI")
          );
          
          if (matchingCards.length > 0) {
            relevantOffers.push({
              offer,
              matchingCards,
              compatibility: matchingCards.some(c => c.cardType === offer.cardType) ? "perfect" : "compatible"
            });
          }
        }
      }
      
      // Sort by compatibility and featured status
      relevantOffers.sort((a, b) => {
        if (a.compatibility === "perfect" && b.compatibility !== "perfect") return -1;
        if (b.compatibility === "perfect" && a.compatibility !== "perfect") return 1;
        if (a.offer.isFeatured && !b.offer.isFeatured) return -1;
        if (b.offer.isFeatured && !a.offer.isFeatured) return 1;
        return 0;
      });
      
      res.json({
        matched_offers: relevantOffers,
        user_cards_count: userCards.length,
        total_matches: relevantOffers.length
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to match offers" });
    }
  });

  // Notification routes
  app.get("/api/users/:userId/notifications", async (req, res) => {
    try {
      const notifications = await storage.getNotifications(req.params.userId);
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.get("/api/users/:userId/notifications/unread", async (req, res) => {
    try {
      const notifications = await storage.getUnreadNotifications(req.params.userId);
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch unread notifications" });
    }
  });

  app.patch("/api/notifications/:notificationId/read", async (req, res) => {
    try {
      const success = await storage.markNotificationAsRead(req.params.notificationId);
      if (success) {
        res.json({ message: "Notification marked as read" });
      } else {
        res.status(404).json({ message: "Notification not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  // Authentication Routes
  // User Authentication
  app.post("/api/auth/user/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (email && password.length >= 6) {
        res.json({ 
          success: true, 
          token: "mock-user-jwt-token",
          user: { id: "user_1", email, role: "user", name: "Demo User" }
        });
      } else {
        res.status(401).json({ 
          success: false, 
          message: "Invalid credentials" 
        });
      }
    } catch (error) {
      res.status(500).json({ message: "Authentication failed" });
    }
  });

  app.post("/api/auth/user/signup", async (req, res) => {
    try {
      const { name, email, phone, password } = req.body;
      
      if (name && email && phone && password.length >= 6) {
        res.json({ 
          success: true, 
          message: "User account created successfully",
          user: { id: "user_new", email, name }
        });
      } else {
        res.status(400).json({ 
          success: false, 
          message: "Invalid user data" 
        });
      }
    } catch (error) {
      res.status(500).json({ message: "Registration failed" });
    }
  });

  // Merchant Authentication  
  app.post("/api/auth/merchant/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (email === "merchant@pizzapalace.com" && password === "merchant123") {
        res.json({ 
          success: true, 
          token: "mock-merchant-jwt-token",
          merchant: { 
            id: "merchant_1", 
            email, 
            businessName: "Pizza Palace",
            role: "merchant" 
          }
        });
      } else if (email && password.length >= 6) {
        res.json({ 
          success: true, 
          token: "mock-merchant-jwt-token",
          merchant: { 
            id: "merchant_demo", 
            email, 
            businessName: "Demo Business",
            role: "merchant" 
          }
        });
      } else {
        res.status(401).json({ 
          success: false, 
          message: "Invalid credentials" 
        });
      }
    } catch (error) {
      res.status(500).json({ message: "Authentication failed" });
    }
  });

  app.post("/api/auth/merchant/signup", async (req, res) => {
    try {
      const { businessName, ownerName, email, phone, category, address, city, state, pincode, password } = req.body;
      
      if (businessName && ownerName && email && phone && password.length >= 6) {
        res.json({ 
          success: true, 
          message: "Merchant account created successfully. Check email for verification.",
          merchant: { id: "merchant_new", email, businessName }
        });
      } else {
        res.status(400).json({ 
          success: false, 
          message: "Invalid merchant data" 
        });
      }
    } catch (error) {
      res.status(500).json({ message: "Registration failed" });
    }
  });

  // Merchant Dashboard Routes
  app.get("/api/merchant/offers", async (req, res) => {
    try {
      // Mock merchant offers
      const offers = [
        {
          id: "1",
          title: "20% OFF Pizza Combo",
          description: "Get 20% off on any large pizza combo with HDFC Credit Card",
          discountValue: "20% OFF",
          validUntil: "2025-02-28",
          isActive: true,
          views: 156,
          redemptions: 12,
        },
        {
          id: "2", 
          title: "Buy 1 Get 1 Margherita",
          description: "Buy one Margherita pizza and get another free",
          discountValue: "Buy 1 Get 1",
          validUntil: "2025-01-31",
          isActive: true,
          views: 234,
          redemptions: 18,
        },
        {
          id: "3",
          title: "Free Delivery on Orders Above ₹500",
          description: "No delivery charges on orders above ₹500",
          discountValue: "Free Delivery",
          validUntil: "2025-03-15",
          isActive: false,
          views: 89,
          redemptions: 5,
        },
      ];
      res.json(offers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch merchant offers" });
    }
  });

  app.get("/api/merchant/locations", async (req, res) => {
    try {
      // Mock merchant locations
      const locations = [
        {
          id: "1",
          name: "Pizza Palace Bandra",
          address: "Shop 15, Linking Road, Bandra West, Mumbai",
          city: "Mumbai",
          isActive: true,
          nearbyUsers: 23,
        },
        {
          id: "2",
          name: "Pizza Palace Andheri", 
          address: "Chakala Industrial Estate, Andheri East, Mumbai",
          city: "Mumbai",
          isActive: true,
          nearbyUsers: 18,
        },
        {
          id: "3",
          name: "Pizza Palace Lower Parel",
          address: "Phoenix Mills, Lower Parel, Mumbai",
          city: "Mumbai",
          isActive: false,
          nearbyUsers: 31,
        },
      ];
      res.json(locations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch merchant locations" });
    }
  });

  app.patch("/api/merchant/offers/:offerId/toggle", async (req, res) => {
    try {
      const { offerId } = req.params;
      const { isActive } = req.body;
      
      // Mock toggle offer status
      res.json({ 
        success: true,
        message: `Offer ${isActive ? 'activated' : 'deactivated'} successfully`,
        offerId,
        isActive
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to update offer status" });
    }
  });

  app.patch("/api/merchant/locations/:locationId/toggle", async (req, res) => {
    try {
      const { locationId } = req.params;
      const { isActive } = req.body;
      
      // Mock toggle location status
      res.json({ 
        success: true,
        message: `Location ${isActive ? 'activated' : 'deactivated'} successfully`,
        locationId,
        isActive
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to update location status" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
