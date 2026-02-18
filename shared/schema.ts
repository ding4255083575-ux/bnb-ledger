import { pgTable, text, serial, integer, numeric, date, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { sql } from "drizzle-orm";

// Enums
export const CURRENCIES = ["USD", "CRC"] as const;
export const PAYMENT_METHODS = ["Cash", "CreditCard", "PayPal", "SINPE"] as const;
export const CHANNELS = ["Airbnb", "Booking", "Walk-in", "Other"] as const;
export const CATEGORIES = ["Groceries", "Salary", "Security", "Utilities", "Maintenance", "Supplies", "Other"] as const;
export const ROLES = ["ADMIN", "STAFF"] as const;
export const LANGUAGES = ["es", "zh"] as const;

// --- Users Table ---
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role", { enum: ROLES }).notNull().default("STAFF"),
  isActive: boolean("is_active").notNull().default(true),
  language: text("language", { enum: LANGUAGES }).notNull().default("es"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, updatedAt: true });
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

// --- Income Table ---
export const income = pgTable("income", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(), 
  roomNumber: text("room_number").notNull(),
  channel: text("channel", { enum: CHANNELS }).notNull(),
  nights: integer("nights").default(1),
  amount: numeric("amount").notNull(),
  currency: text("currency", { enum: CURRENCIES }).notNull(),
  paymentMethod: text("payment_method", { enum: PAYMENT_METHODS }).notNull(),
  note: text("note"),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertIncomeSchema = createInsertSchema(income).omit({ id: true, createdAt: true });
export type Income = typeof income.$inferSelect;
export type InsertIncome = z.infer<typeof insertIncomeSchema>;

// --- Expense Table ---
export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  category: text("category", { enum: CATEGORIES }).notNull(),
  vendor: text("vendor").notNull(),
  description: text("description").notNull(),
  amount: numeric("amount").notNull(),
  currency: text("currency", { enum: CURRENCIES }).notNull(),
  paymentMethod: text("payment_method", { enum: PAYMENT_METHODS }).notNull(),
  receiptImagePath: text("receipt_image_path"),
  note: text("note"),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true, createdAt: true });
export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;

// --- Exchange Rates Table ---
export const exchangeRates = pgTable("exchange_rates", {
  id: serial("id").primaryKey(),
  date: date("date").notNull().unique(),
  crcPerUsd: numeric("crc_per_usd").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertExchangeRateSchema = createInsertSchema(exchangeRates).omit({ id: true, createdAt: true });
export type ExchangeRate = typeof exchangeRates.$inferSelect;
export type InsertExchangeRate = z.infer<typeof insertExchangeRateSchema>;

// --- Opening Balances Table ---
export const openingBalances = pgTable("opening_balances", {
  id: serial("id").primaryKey(),
  asOfDate: date("as_of_date").notNull(),
  paymentMethod: text("payment_method", { enum: PAYMENT_METHODS }).notNull(),
  currency: text("currency", { enum: CURRENCIES }).notNull(),
  amount: numeric("amount").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertOpeningBalanceSchema = createInsertSchema(openingBalances).omit({ id: true, createdAt: true });
export type OpeningBalance = typeof openingBalances.$inferSelect;
export type InsertOpeningBalance = z.infer<typeof insertOpeningBalanceSchema>;
