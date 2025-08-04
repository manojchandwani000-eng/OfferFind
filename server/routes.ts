import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookmarkSchema, insertUserSchema, insertUserCardSchema, insertNotificationSchema } from "@shared/schema";
import multer from "multer";
import fs from "fs/promises";
import path from "path";

const upload = multer({ dest: "uploads/" });

export async function registerRoutes(app: Express): Promise<Server> {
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

  const httpServer = createServer(app);
  return httpServer;
}
