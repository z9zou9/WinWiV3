import { pgTable, serial, varchar, text, numeric, integer, boolean, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./auth";

export const userProfilesTable = pgTable("user_profiles", {
  userId: varchar("user_id").primaryKey().references(() => usersTable.id, { onDelete: "cascade" }),
  balance: numeric("balance", { precision: 14, scale: 4 }).notNull().default("0"),
  pendingBalance: numeric("pending_balance", { precision: 14, scale: 4 }).notNull().default("0"),
  totalEarned: numeric("total_earned", { precision: 14, scale: 4 }).notNull().default("0"),
  totalWithdrawn: numeric("total_withdrawn", { precision: 14, scale: 4 }).notNull().default("0"),
  status: varchar("status", { length: 20 }).notNull().default("active"),
  riskScore: integer("risk_score").notNull().default(0),
  isAdmin: boolean("is_admin").notNull().default(false),
  lastIp: varchar("last_ip", { length: 45 }),
  deviceFingerprint: varchar("device_fingerprint", { length: 255 }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type UserProfile = typeof userProfilesTable.$inferSelect;
export type InsertUserProfile = typeof userProfilesTable.$inferInsert;

export const offersTable = pgTable("offers", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 50 }).notNull(),
  payout: numeric("payout", { precision: 14, scale: 4 }).notNull(),
  imageUrl: varchar("image_url", { length: 512 }),
  offerUrl: text("offer_url").notNull(),
  difficulty: varchar("difficulty", { length: 20 }).default("medium"),
  estimatedTime: varchar("estimated_time", { length: 100 }),
  isActive: boolean("is_active").notNull().default(true),
  totalClicks: integer("total_clicks").notNull().default(0),
  totalConversions: integer("total_conversions").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertOfferSchema = createInsertSchema(offersTable).omit({ id: true, totalClicks: true, totalConversions: true, createdAt: true, updatedAt: true });
export type InsertOffer = z.infer<typeof insertOfferSchema>;
export type Offer = typeof offersTable.$inferSelect;

export const offerClicksTable = pgTable("offer_clicks", {
  id: serial("id").primaryKey(),
  clickId: varchar("click_id", { length: 64 }).notNull().unique(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => usersTable.id),
  offerId: integer("offer_id").notNull().references(() => offersTable.id),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  deviceFingerprint: varchar("device_fingerprint", { length: 255 }),
  status: varchar("status", { length: 20 }).notNull().default("clicked"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_clicks_click_id").on(table.clickId),
  index("idx_clicks_user_id").on(table.userId),
  index("idx_clicks_offer_id").on(table.offerId),
]);

export type OfferClick = typeof offerClicksTable.$inferSelect;

export const conversionsTable = pgTable("conversions", {
  id: serial("id").primaryKey(),
  clickId: varchar("click_id", { length: 128 }).notNull().unique(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => usersTable.id),
  offerId: integer("offer_id").references(() => offersTable.id),
  amount: numeric("amount", { precision: 14, scale: 4 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  postbackData: jsonb("postback_data"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_conversions_user_id").on(table.userId),
  index("idx_conversions_user_created").on(table.userId, table.createdAt),
]);

export type Conversion = typeof conversionsTable.$inferSelect;

export const withdrawalsTable = pgTable("withdrawals", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => usersTable.id),
  amount: numeric("amount", { precision: 14, scale: 4 }).notNull(),
  method: varchar("method", { length: 50 }).notNull(),
  address: varchar("address", { length: 512 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_withdrawals_user_id").on(table.userId),
  index("idx_withdrawals_status").on(table.status),
]);

export const insertWithdrawalSchema = createInsertSchema(withdrawalsTable).omit({ id: true, status: true, adminNote: true, createdAt: true, updatedAt: true });
export type InsertWithdrawal = z.infer<typeof insertWithdrawalSchema>;
export type Withdrawal = typeof withdrawalsTable.$inferSelect;

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => usersTable.id),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  type: varchar("type", { length: 20 }).notNull().default("info"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_notifications_user_id").on(table.userId),
  index("idx_notifications_is_read").on(table.isRead),
]);

export type Notification = typeof notificationsTable.$inferSelect;

export const fraudEventsTable = pgTable("fraud_events", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => usersTable.id),
  type: varchar("type", { length: 50 }).notNull(),
  severity: varchar("severity", { length: 20 }).notNull().default("low"),
  details: text("details").notNull(),
  resolved: boolean("resolved").notNull().default(false),
  ipAddress: varchar("ip_address", { length: 45 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_fraud_user_id").on(table.userId),
  index("idx_fraud_resolved").on(table.resolved),
]);

export type FraudEvent = typeof fraudEventsTable.$inferSelect;

export const adminLogsTable = pgTable("admin_logs", {
  id: serial("id").primaryKey(),
  adminId: varchar("admin_id", { length: 255 }).notNull().references(() => usersTable.id),
  action: varchar("action", { length: 100 }).notNull(),
  targetId: varchar("target_id", { length: 255 }),
  targetType: varchar("target_type", { length: 50 }),
  details: jsonb("details"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AdminLog = typeof adminLogsTable.$inferSelect;

export const platformSettingsTable = pgTable("platform_settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type PlatformSetting = typeof platformSettingsTable.$inferSelect;

export const offerwallNetworksTable = pgTable("offerwall_networks", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  logoData: text("logo_data"),
  accentColor: varchar("accent_color", { length: 20 }).notNull().default("#6366f1"),
  iframeUrlTemplate: text("iframe_url_template").notNull(),
  apiKey: varchar("api_key", { length: 500 }),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type OfferwallNetwork = typeof offerwallNetworksTable.$inferSelect;
export type InsertOfferwallNetwork = typeof offerwallNetworksTable.$inferInsert;

export const contactMessagesTable = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ContactMessage = typeof contactMessagesTable.$inferSelect;

// ── AI Feedback ───────────────────────────────────────────────────────────────
export const aiFeedbackTable = pgTable("ai_feedback", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 255 }).references(() => usersTable.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  model: varchar("model", { length: 30 }).notNull().default("gemini"),
  feedback: varchar("feedback", { length: 10 }).notNull(),
  country: varchar("country", { length: 100 }),
  device: varchar("device", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AiFeedback = typeof aiFeedbackTable.$inferSelect;

// ── AI Query Patterns (learning) ──────────────────────────────────────────────
export const aiPatternsTable = pgTable("ai_patterns", {
  id: serial("id").primaryKey(),
  queryType: varchar("query_type", { length: 60 }).notNull(),
  country: varchar("country", { length: 100 }).notNull().default(""),
  device: varchar("device", { length: 50 }).notNull().default(""),
  count: integer("count").notNull().default(1),
  upvotes: integer("upvotes").notNull().default(0),
  downvotes: integer("downvotes").notNull().default(0),
  lastSeen: timestamp("last_seen", { withTimezone: true }).notNull().defaultNow(),
});

export type AiPattern = typeof aiPatternsTable.$inferSelect;

// ── AI Per-User Insights (personalized learning) ─────────────────────────────
export const aiUserInsightsTable = pgTable("ai_user_insights", {
  userId: varchar("user_id", { length: 255 }).primaryKey().references(() => usersTable.id, { onDelete: "cascade" }),
  topNetworks: jsonb("top_networks").notNull().default([]),
  preferredOfferType: varchar("preferred_offer_type", { length: 60 }),
  avgEarningPerOffer: numeric("avg_earning_per_offer", { precision: 14, scale: 4 }).default("0"),
  totalCompletedOffers: integer("total_completed_offers").notNull().default(0),
  successRate: numeric("success_rate", { precision: 5, scale: 2 }).default("0"),
  preferredWithdrawalMethod: varchar("preferred_withdrawal_method", { length: 50 }),
  totalWithdrawals: integer("total_withdrawals").notNull().default(0),
  bestEarningDay: varchar("best_earning_day", { length: 20 }),
  lastComputedAt: timestamp("last_computed_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type AiUserInsight = typeof aiUserInsightsTable.$inferSelect;
