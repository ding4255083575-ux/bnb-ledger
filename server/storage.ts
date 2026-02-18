import { 
  income, type Income, type InsertIncome,
  expenses, type Expense, type InsertExpense,
  exchangeRates, type ExchangeRate, type InsertExchangeRate,
  openingBalances, type OpeningBalance, type InsertOpeningBalance,
  users, type User, type InsertUser
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<InsertUser>): Promise<User>;

  getIncome(filters?: { from?: string; to?: string }): Promise<Income[]>;
  createIncome(income: InsertIncome): Promise<Income>;
  updateIncome(id: number, income: Partial<InsertIncome>): Promise<Income>;
  deleteIncome(id: number): Promise<void>;

  getExpenses(filters?: { from?: string; to?: string }): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  updateExpense(id: number, expense: Partial<InsertExpense>): Promise<Expense>;
  deleteExpense(id: number): Promise<void>;

  getExchangeRates(): Promise<ExchangeRate[]>;
  createExchangeRate(rate: InsertExchangeRate): Promise<ExchangeRate>;
  deleteExchangeRate(id: number): Promise<void>;

  getOpeningBalances(): Promise<OpeningBalance[]>;
  createOpeningBalance(balance: InsertOpeningBalance): Promise<OpeningBalance>;
  updateOpeningBalance(id: number, balance: Partial<InsertOpeningBalance>): Promise<OpeningBalance>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.id);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(insertUser).returning();
    return newUser;
  }

  async updateUser(id: number, data: Partial<InsertUser>): Promise<User> {
    const [updated] = await db.update(users).set({ ...data, updatedAt: new Date() }).where(eq(users.id, id)).returning();
    return updated;
  }

  async getIncome(filters?: { from?: string; to?: string }): Promise<Income[]> {
    const conditions = [];
    if (filters?.from) conditions.push(gte(income.date, filters.from));
    if (filters?.to) conditions.push(lte(income.date, filters.to));

    if (conditions.length > 0) {
      return await db.select().from(income).where(and(...conditions)).orderBy(desc(income.date));
    }
    return await db.select().from(income).orderBy(desc(income.date));
  }

  async createIncome(insertIncome: InsertIncome): Promise<Income> {
    const [newIncome] = await db.insert(income).values(insertIncome).returning();
    return newIncome;
  }

  async updateIncome(id: number, updateIncome: Partial<InsertIncome>): Promise<Income> {
    const [updated] = await db.update(income).set(updateIncome).where(eq(income.id, id)).returning();
    return updated;
  }

  async deleteIncome(id: number): Promise<void> {
    await db.delete(income).where(eq(income.id, id));
  }

  async getExpenses(filters?: { from?: string; to?: string }): Promise<Expense[]> {
    const conditions = [];
    if (filters?.from) conditions.push(gte(expenses.date, filters.from));
    if (filters?.to) conditions.push(lte(expenses.date, filters.to));

    if (conditions.length > 0) {
      return await db.select().from(expenses).where(and(...conditions)).orderBy(desc(expenses.date));
    }
    return await db.select().from(expenses).orderBy(desc(expenses.date));
  }

  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    const [newExpense] = await db.insert(expenses).values(insertExpense).returning();
    return newExpense;
  }

  async updateExpense(id: number, updateExpense: Partial<InsertExpense>): Promise<Expense> {
    const [updated] = await db.update(expenses).set(updateExpense).where(eq(expenses.id, id)).returning();
    return updated;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  async getExchangeRates(): Promise<ExchangeRate[]> {
    return await db.select().from(exchangeRates).orderBy(desc(exchangeRates.date));
  }

  async createExchangeRate(insertRate: InsertExchangeRate): Promise<ExchangeRate> {
    const [rate] = await db.insert(exchangeRates).values(insertRate).returning();
    return rate;
  }

  async deleteExchangeRate(id: number): Promise<void> {
    await db.delete(exchangeRates).where(eq(exchangeRates.id, id));
  }

  async getOpeningBalances(): Promise<OpeningBalance[]> {
    return await db.select().from(openingBalances);
  }

  async createOpeningBalance(insertBalance: InsertOpeningBalance): Promise<OpeningBalance> {
    const [balance] = await db.insert(openingBalances).values(insertBalance).returning();
    return balance;
  }

  async updateOpeningBalance(id: number, updateBalance: Partial<InsertOpeningBalance>): Promise<OpeningBalance> {
    const [updated] = await db.update(openingBalances).set(updateBalance).where(eq(openingBalances.id, id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
