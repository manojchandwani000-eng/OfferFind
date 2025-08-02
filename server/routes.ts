import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookmarkSchema } from "@shared/schema";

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

  const httpServer = createServer(app);
  return httpServer;
}
