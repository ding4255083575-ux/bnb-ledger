import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api, dateRangeSchema } from "@shared/routes";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import express from "express";
import { CURRENCIES, PAYMENT_METHODS } from "@shared/schema";

// Setup upload directory
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Serve uploaded files
  app.use('/uploads', express.static(uploadDir));

  // --- API Routes ---

  // Upload Endpoint
  app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl });
  });

  // Income
  app.get(api.income.list.path, async (req, res) => {
    const filters = dateRangeSchema.parse(req.query);
    const income = await storage.getIncome(filters);
    res.json(income);
  });

  app.post(api.income.create.path, async (req, res) => {
    try {
      const input = api.income.create.input.parse(req.body);
      const income = await storage.createIncome(input);
      res.status(201).json(income);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.put(api.income.update.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const input = api.income.update.input.parse(req.body);
    const updated = await storage.updateIncome(id, input);
    res.json(updated);
  });

  app.delete(api.income.delete.path, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteIncome(id);
    res.status(204).end();
  });

  // Expenses
  app.get(api.expenses.list.path, async (req, res) => {
    const filters = dateRangeSchema.parse(req.query);
    const expenses = await storage.getExpenses(filters);
    res.json(expenses);
  });

  app.post(api.expenses.create.path, async (req, res) => {
    try {
      const input = api.expenses.create.input.parse(req.body);
      const expense = await storage.createExpense(input);
      res.status(201).json(expense);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.put(api.expenses.update.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const input = api.expenses.update.input.parse(req.body);
    const updated = await storage.updateExpense(id, input);
    res.json(updated);
  });

  app.delete(api.expenses.delete.path, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteExpense(id);
    res.status(204).end();
  });

  // Exchange Rates
  app.get(api.exchangeRates.list.path, async (req, res) => {
    const rates = await storage.getExchangeRates();
    res.json(rates);
  });

  app.post(api.exchangeRates.create.path, async (req, res) => {
    try {
      const input = api.exchangeRates.create.input.parse(req.body);
      const rate = await storage.createExchangeRate(input);
      res.status(201).json(rate);
    } catch (err) {
      // Handle unique constraint violation
      return res.status(400).json({ message: "Invalid data or date already exists" });
    }
  });

  app.delete(api.exchangeRates.delete.path, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteExchangeRate(id);
    res.status(204).end();
  });

  // Opening Balances
  app.get(api.openingBalances.list.path, async (req, res) => {
    const balances = await storage.getOpeningBalances();
    res.json(balances);
  });

  app.post(api.openingBalances.create.path, async (req, res) => {
    const input = api.openingBalances.create.input.parse(req.body);
    const balance = await storage.createOpeningBalance(input);
    res.status(201).json(balance);
  });

  app.put(api.openingBalances.update.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const input = api.openingBalances.update.input.parse(req.body);
    const updated = await storage.updateOpeningBalance(id, input);
    res.json(updated);
  });

  // Dashboard Stats
  app.get(api.dashboard.stats.path, async (req, res) => {
    const filters = dateRangeSchema.parse(req.query);

    // Fetch all data needed
    const incomeList = await storage.getIncome(filters);
    const expenseList = await storage.getExpenses(filters);
    const openingBalancesList = await storage.getOpeningBalances();
    const rates = await storage.getExchangeRates();

    // Helper to get rate
    // Rates are ordered by date desc.
    const getRate = (targetDate: string) => {
      // Find rate on date, or most recent previous
      const rate = rates.find(r => r.date === targetDate) || 
                   rates.find(r => r.date < targetDate);
      return rate ? parseFloat(rate.crcPerUsd) : null;
    };

    // Use latest rate for balance conversion if no specific date context?
    // User requirement: "USD-equivalent (base currency) using exchange rates"
    // For totals, we convert transaction by transaction? Or just the final total?
    // Requirement 5d: "USD-equivalent totals... using exchange rates"
    // Requirement 3: "Conversion rule: use same-day rate; if missing, use most recent previous rate"
    // So we must convert EACH transaction.

    const convertToUsd = (amount: number, currency: string, date: string): number => {
      if (currency === 'USD') return amount;
      const rate = getRate(date);
      if (!rate) return 0; // Or handle error?
      return amount / rate;
    };
    
    // Latest rate for current balance conversion
    const latestRate = rates[0] ? parseFloat(rates[0].crcPerUsd) : 500; // Default or null?

    // 1. Totals by Currency
    const incomeByCurrency: Record<string, number> = { USD: 0, CRC: 0 };
    const expensesByCurrency: Record<string, number> = { USD: 0, CRC: 0 };
    let usdEquivalentTotalIncome = 0;
    let usdEquivalentTotalExpense = 0;

    incomeList.forEach(item => {
      const amt = parseFloat(item.amount);
      incomeByCurrency[item.currency] = (incomeByCurrency[item.currency] || 0) + amt;
      usdEquivalentTotalIncome += convertToUsd(amt, item.currency, item.date);
    });

    expenseList.forEach(item => {
      const amt = parseFloat(item.amount);
      expensesByCurrency[item.currency] = (expensesByCurrency[item.currency] || 0) + amt;
      usdEquivalentTotalExpense += convertToUsd(amt, item.currency, item.date);
    });

    const netProfitByCurrency = {
      USD: incomeByCurrency.USD - expensesByCurrency.USD,
      CRC: incomeByCurrency.CRC - expensesByCurrency.CRC,
    };

    const usdEquivalentNetProfit = usdEquivalentTotalIncome - usdEquivalentTotalExpense;

    // 2. Balances by Payment Method
    // Balance = Opening + Income - Expense (All time, unless filters applied? Usually Balance is Current Balance)
    // If filters are applied to "Dashboard", usually "Totals" respect filters, but "Balances" might be "As of today"?
    // The prompt says "Dashboard: Date range selector... Show totals... Show balances".
    // Usually balances are cumulative. I will calculate ALL time balances for the "Balance" section, ignoring date filter, OR 
    // maybe "Opening Balance" implies we need to respect the "Opening Balance" table + all transactions.
    // Let's assume Balances are ALWAYS "Current Status" (all time).
    
    // Fetch ALL transactions for balance calculation (ignore filters)
    const allIncome = await storage.getIncome();
    const allExpenses = await storage.getExpenses();
    
    const balances = PAYMENT_METHODS.map(method => {
      let usdAmount = 0;
      let crcAmount = 0;

      // Add Opening
      const obs = openingBalancesList.filter(ob => ob.paymentMethod === method);
      obs.forEach(ob => {
        if (ob.currency === 'USD') usdAmount += parseFloat(ob.amount);
        if (ob.currency === 'CRC') crcAmount += parseFloat(ob.amount);
      });

      // Add Income
      allIncome.filter(i => i.paymentMethod === method).forEach(i => {
         if (i.currency === 'USD') usdAmount += parseFloat(i.amount);
         if (i.currency === 'CRC') crcAmount += parseFloat(i.amount);
      });

      // Subtract Expenses
      allExpenses.filter(e => e.paymentMethod === method).forEach(e => {
         if (e.currency === 'USD') usdAmount -= parseFloat(e.amount);
         if (e.currency === 'CRC') crcAmount -= parseFloat(e.amount);
      });

      // Convert total CRC balance to USD using LATEST rate
      const crcToUsd = latestRate ? crcAmount / latestRate : 0;
      const usdEquivalent = usdAmount + crcToUsd;

      return {
        paymentMethod: method,
        usdAmount,
        crcAmount,
        usdEquivalent
      };
    });

    res.json({
      incomeByCurrency,
      expensesByCurrency,
      netProfitByCurrency,
      balances,
      usdEquivalentTotal: usdEquivalentNetProfit
    });
  });

  // --- SEED DATA ---
  const existingRates = await storage.getExchangeRates();
  if (existingRates.length === 0) {
    console.log("Seeding database...");
    
    // 1. Exchange Rates
    const today = new Date().toISOString().split('T')[0];
    await storage.createExchangeRate({ date: today, crcPerUsd: "500" });
    
    // 2. Opening Balances
    await storage.createOpeningBalance({ 
      asOfDate: today, 
      paymentMethod: "Cash", 
      currency: "USD", 
      amount: "1000" 
    });
    await storage.createOpeningBalance({ 
      asOfDate: today, 
      paymentMethod: "Cash", 
      currency: "CRC", 
      amount: "50000" 
    });

    // 3. Income
    await storage.createIncome({
      date: today,
      roomNumber: "101",
      channel: "Airbnb",
      nights: 2,
      amount: "200",
      currency: "USD",
      paymentMethod: "CreditCard",
      note: "Guest: John Doe"
    });

    // 4. Expenses
    await storage.createExpense({
      date: today,
      category: "Groceries",
      vendor: "Supermercado",
      description: "Breakfast supplies",
      amount: "15000",
      currency: "CRC",
      paymentMethod: "Cash",
      note: "Eggs, bread, milk"
    });
    
    console.log("Seeding complete.");
  }

  return httpServer;
}
