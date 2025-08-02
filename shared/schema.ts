import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp } from "drizzle-orm/pg-core";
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

export const offers = pgTable("offers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  fullDescription: text("full_description").notNull(),
  bankId: varchar("bank_id").notNull(),
  categoryId: varchar("category_id").notNull(),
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

export const bookmarks = pgTable("bookmarks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  offerId: varchar("offer_id").notNull(),
  userId: varchar("user_id").notNull().default("default_user"), // For demo purposes
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCategorySchema = createInsertSchema(categories).omit({ id: true });
export const insertBankSchema = createInsertSchema(banks).omit({ id: true });
export const insertOfferSchema = createInsertSchema(offers).omit({ id: true });
export const insertBannerOfferSchema = createInsertSchema(bannerOffers).omit({ id: true });
export const insertBookmarkSchema = createInsertSchema(bookmarks).omit({ id: true, createdAt: true });

export type Category = typeof categories.$inferSelect;
export type Bank = typeof banks.$inferSelect;
export type Offer = typeof offers.$inferSelect;
export type BannerOffer = typeof bannerOffers.$inferSelect;
export type Bookmark = typeof bookmarks.$inferSelect;

export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type InsertBank = z.infer<typeof insertBankSchema>;
export type InsertOffer = z.infer<typeof insertOfferSchema>;
export type InsertBannerOffer = z.infer<typeof insertBannerOfferSchema>;
export type InsertBookmark = z.infer<typeof insertBookmarkSchema>;
