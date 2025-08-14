import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, decimal, jsonb, unique, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  stripeCustomerId: text("stripe_customer_id"),
  emailVerifiedAt: timestamp("email_verified_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  shortDescription: text("short_description").notNull(),
  videoUrl: text("video_url"),
  imageUrl: text("image_url"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  tags: jsonb("tags").$type<string[]>(),
  technologies: jsonb("technologies").$type<string[]>(),
  features: jsonb("features").$type<string[]>(),
  isActive: boolean("is_active").default(true).notNull(),
  rating: decimal("rating", { precision: 3, scale: 2 }).default("0"),
  reviewCount: integer("review_count").default(0).notNull(),
  salesCount: integer("sales_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const purchases = pgTable("purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  productId: varchar("product_id").notNull().references(() => products.id),
  provider: text("provider").default("stripe"), // 'stripe', 'paypal', etc.
  providerRef: text("provider_ref"), // session_id, payment_intent_id, etc.
  stripePaymentIntentId: text("stripe_payment_intent_id"), // Keep for backward compatibility
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  // Unique constraint to prevent duplicate purchases
  uniqueUserProduct: unique("unique_user_product").on(table.userId, table.productId),
}));

export const productAssets = pgTable("product_assets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  type: text("type").notNull(), // 'video', 'doc', 'zip', 'template'
  title: text("title").notNull(),
  url: text("url").notNull(),
  order: integer("order").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  productId: varchar("product_id").notNull().references(() => products.id),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const authAttempts = pgTable("auth_attempts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").notNull(),
  ip: varchar("ip").notNull(),
  success: boolean("success").default(false).notNull(),
  type: text("type").default("login").notNull(), // 'login', 'register', 'email_verification'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const emailVerificationTokens = pgTable("email_verification_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: text("token").unique().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  stripeCustomerId: true,
  createdAt: true,
});

export const insertProductSchema = createInsertSchema(products, {
  price: z.coerce.number().min(0),
  description: z.string().max(5000), // Limit description to 5000 chars
  imageUrl: z.string().max(2000).optional(), // Limit image URL to 2000 chars
  videoUrl: z.string().max(500).optional(), // Limit video URL to 500 chars
}).omit({
  id: true,
  rating: true,
  reviewCount: true,
  salesCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPurchaseSchema = createInsertSchema(purchases).omit({
  id: true,
  createdAt: true,
});

export const insertProductAssetSchema = createInsertSchema(productAssets).omit({
  id: true,
  createdAt: true,
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
});

export const insertAuthAttemptSchema = createInsertSchema(authAttempts).omit({
  id: true,
  createdAt: true,
});

export const insertEmailVerificationTokenSchema = createInsertSchema(emailVerificationTokens).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Purchase = typeof purchases.$inferSelect;
export type InsertPurchase = z.infer<typeof insertPurchaseSchema>;
export type ProductAsset = typeof productAssets.$inferSelect;
export type InsertProductAsset = z.infer<typeof insertProductAssetSchema>;
export type Review = typeof reviews.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type AuthAttempt = typeof authAttempts.$inferSelect;
export type InsertAuthAttempt = z.infer<typeof insertAuthAttemptSchema>;
export type EmailVerificationToken = typeof emailVerificationTokens.$inferSelect;
export type InsertEmailVerificationToken = z.infer<typeof insertEmailVerificationTokenSchema>;

// Product price mappings for Stripe checkout sessions
export const productPrices = pgTable("product_prices", {
  productId: text("product_id").references(() => products.id).notNull(),
  stripePriceId: text("stripe_price_id").primaryKey(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProductPriceSchema = createInsertSchema(productPrices);
export type InsertProductPrice = z.infer<typeof insertProductPriceSchema>;
export type SelectProductPrice = typeof productPrices.$inferSelect;

// Product content blocks - new structured content system
export const productBlocks = pgTable("product_blocks", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: text("product_id").references(() => products.id).notNull(),
  kind: text("kind").notNull(), // video, doc, download, repo, image_gallery, text, faq, changelog, requirements, quick_links
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  bodyMd: text("body_md"), // Markdown content
  url: text("url"), // External URL if applicable
  metaJson: jsonb("meta_json"), // Additional metadata as JSON
  sortOrder: integer("sort_order").default(0),
  isPrivate: boolean("is_private").default(true), // true = only visible after purchase
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  productSortIdx: index("product_blocks_product_sort_idx").on(table.productId, table.sortOrder),
}));

export const insertProductBlockSchema = createInsertSchema(productBlocks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type ProductBlock = typeof productBlocks.$inferSelect;
export type InsertProductBlock = z.infer<typeof insertProductBlockSchema>;
