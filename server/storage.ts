import { 
  income, type Income, type InsertIncome,
  expenses, type Expense, type InsertExpense,
  exchangeRates, type ExchangeRate, type InsertExchangeRate,
  openingBalances, type OpeningBalance, type InsertOpeningBalance
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte } from "drizzle-orm";

export interface IStorage {
  // Income
  getIncome(filters?: { from?: string; to?: string }): Promise<Income[]>;
  createIncome(income: InsertIncome): Promise<Income>;
  updateIncome(id: number, income: Partial<InsertIncome>): Promise<Income>;
  deleteIncome(id: number): Promise<void>;

  // Expenses
  getExpenses(filters?: { from?: string; to?: string }): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  updateExpense(id: number, expense: Partial<InsertExpense>): Promise<Expense>;
  deleteExpense(id: number): Promise<void>;

  // Exchange Rates
  getExchangeRates(): Promise<ExchangeRate[]>;
  createExchangeRate(rate: InsertExchangeRate): Promise<ExchangeRate>;
  deleteExchangeRate(id: number): Promise<void>;

  // Opening Balances
  getOpeningBalances(): Promise<OpeningBalance[]>;
  createOpeningBalance(balance: InsertOpeningBalance): Promise<OpeningBalance>;
  updateOpeningBalance(id: number, balance: Partial<InsertOpeningBalance>): Promise<OpeningBalance>;
}

export class DatabaseStorage implements IStorage {
  // Income
  async getIncome(filters?: { from?: string; to?: string }): Promise<Income[]> {
    let query = db.select().from(income).orderBy(desc(income.date));
    
    if (filters?.from) {
      // @ts-ignore
      query = query.where(gte(income.date, filters.from));
    }
    if (filters?.to) {
      // @ts-ignore
      query = query.where(lte(income.date, filters.to));
    }
    
    return await query;
  }

  async createIncome(insertIncome: InsertIncome): Promise<Income> {
    const [newIncome] = await db.insert(income).values(insertIncome).returning();
    return newIncome;
  }

  async updateIncome(id: number, updateIncome: Partial<InsertIncome>): Promise<Income> {
    const [updated] = await db
      .update(income)
      .set(updateIncome)
      .where(eq(income.id, id))
      .returning();
    return updated;
  }

  async deleteIncome(id: number): Promise<void> {
    await db.delete(income).where(eq(income.id, id));
  }

  // Expenses
  async getExpenses(filters?: { from?: string; to?: string }): Promise<Expense[]> {
    let query = db.select().from(expenses).orderBy(desc(expenses.date));

    if (filters?.from) {
      // @ts-ignore
      query = query.where(gte(expenses.date, filters.from));
    }
    if (filters?.to) {
      // @ts-ignore
      query = query.where(lte(expenses.date, filters.to));
    }

    return await query;
  }

  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    const [newExpense] = await db.insert(expenses).values(insertExpense).returning();
    return newExpense;
  }

  async updateExpense(id: number, updateExpense: Partial<InsertExpense>): Promise<Expense> {
    const [updated] = await db
      .update(expenses)
      .set(updateExpense)
      .where(eq(expenses.id, id))
      .returning();
    return updated;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  // Exchange Rates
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

  // Opening Balances
  async getOpeningBalances(): Promise<OpeningBalance[]> {
    return await db.select().from(openingBalances);
  }

  async createOpeningBalance(insertBalance: InsertOpeningBalance): Promise<OpeningBalance> {
    const [balance] = await db.insert(openingBalances).values(insertBalance).returning();
    return balance;
  }

  async updateOpeningBalance(id: number, updateBalance: Partial<InsertOpeningBalance>): Promise<OpeningBalance> {
    const [updated] = await db
      .update(openingBalances)
      .set(updateBalance)
      .where(eq(openingBalances.id, id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
