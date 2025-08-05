import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, decimal, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
});

export const banks = pgTable("banks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  logo: text("logo").notNull(),
});



export const bannerOffers = pgTable("banner_offers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
  image: text("image").notNull(),
  gradientFrom: text("gradient_from").notNull(),
  gradientTo: text("gradient_to").notNull(),
  buttonText: text("button_text").notNull(),
  offerId: varchar("offer_id"),
});

// Users table for authentication and personalization
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  phone: text("phone"),
  password: text("password").notNull(),
  userType: text("user_type").notNull().default("customer"), // customer, merchant, admin
  isVerified: boolean("is_verified").default(false),
  location: text("location"),
  preferences: jsonb("preferences"),
  notificationPreferences: jsonb("notification_preferences").default('{"location": true, "offers": true, "marketing": false}'),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User bank cards for offer matching
export const userCards = pgTable("user_cards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  bankId: varchar("bank_id").notNull(),
  cardType: text("card_type").notNull(), // Credit Card, Debit Card
  cardNumber: text("card_number_masked"), // Last 4 digits only
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Merchants table with location data
export const merchants = pgTable("merchants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  category: text("category").notNull(),
  logo: text("logo"),
  website: text("website"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Merchant locations for geo-targeting
export const merchantLocations = pgTable("merchant_locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  merchantId: varchar("merchant_id").notNull(),
  name: text("name").notNull(), // Store name/branch
  address: text("address").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  pincode: text("pincode").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Enhanced offers table with merchant and location support
export const offers = pgTable("offers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  fullDescription: text("full_description").notNull(),
  bankId: varchar("bank_id").notNull(),
  categoryId: varchar("category_id").notNull(),
  merchantId: varchar("merchant_id"), // Link to merchant
  cardType: text("card_type").notNull(), // Credit Card, Debit Card, UPI
  discountType: text("discount_type").notNull(), // percentage, flat, cashback
  discountValue: text("discount_value").notNull(),
  minOrderValue: integer("min_order_value"),
  maxDiscount: integer("max_discount"),
  validUntil: text("valid_until").notNull(),
  image: text("image").notNull(),
  termsAndConditions: text("terms_and_conditions").array().notNull(),
  isTrending: boolean("is_trending").default(false),
  isFeatured: boolean("is_featured").default(false),
  isLocationBased: boolean("is_location_based").default(false),
  sourceUrl: text("source_url"), // For crawled offers
  crawledAt: timestamp("crawled_at"),
  status: text("status").default("active"), // active, inactive, expired
  createdAt: timestamp("created_at").defaultNow(),
});

// Notifications table for real-time alerts
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  offerId: varchar("offer_id").notNull(),
  merchantLocationId: varchar("merchant_location_id"),
  type: text("type").notNull(), // location_based, new_offer, expiring_soon
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  isSent: boolean("is_sent").default(false),
  triggeredAt: timestamp("triggered_at").defaultNow(),
  sentAt: timestamp("sent_at"),
});

export const bookmarks = pgTable("bookmarks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  offerId: varchar("offer_id").notNull(),
  userId: varchar("user_id").notNull().default("default_user"), // For demo purposes
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for all tables
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true });
export const insertBankSchema = createInsertSchema(banks).omit({ id: true });
export const insertOfferSchema = createInsertSchema(offers).omit({ id: true, createdAt: true });
export const insertBannerOfferSchema = createInsertSchema(bannerOffers).omit({ id: true });
export const insertBookmarkSchema = createInsertSchema(bookmarks).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertUserCardSchema = createInsertSchema(userCards).omit({ id: true, createdAt: true });
export const insertMerchantSchema = createInsertSchema(merchants).omit({ id: true, createdAt: true });
export const insertMerchantLocationSchema = createInsertSchema(merchantLocations).omit({ id: true, createdAt: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, triggeredAt: true });

// Select types for all tables
export type Category = typeof categories.$inferSelect;
export type Bank = typeof banks.$inferSelect;
export type Offer = typeof offers.$inferSelect;
export type BannerOffer = typeof bannerOffers.$inferSelect;
export type Bookmark = typeof bookmarks.$inferSelect;
export type User = typeof users.$inferSelect;
export type UserCard = typeof userCards.$inferSelect;
export type Merchant = typeof merchants.$inferSelect;
export type MerchantLocation = typeof merchantLocations.$inferSelect;
export type Notification = typeof notifications.$inferSelect;

// Insert types for all tables
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type InsertBank = z.infer<typeof insertBankSchema>;
export type InsertOffer = z.infer<typeof insertOfferSchema>;
export type InsertBannerOffer = z.infer<typeof insertBannerOfferSchema>;
export type InsertBookmark = z.infer<typeof insertBookmarkSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertUserCard = z.infer<typeof insertUserCardSchema>;
export type InsertMerchant = z.infer<typeof insertMerchantSchema>;
export type InsertMerchantLocation = z.infer<typeof insertMerchantLocationSchema>;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
