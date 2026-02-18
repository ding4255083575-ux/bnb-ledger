import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api, dateRangeSchema } from "@shared/routes";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import express from "express";
import { CURRENCIES, PAYMENT_METHODS } from "@shared/schema";
import bcrypt from "bcryptjs";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";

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
  limits: { fileSize: 10 * 1024 * 1024 },
});

declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  next();
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  const user = await storage.getUser(req.session.userId);
  if (!user || user.role !== "ADMIN") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const PgSession = connectPgSimple(session);
  app.use(session({
    store: new PgSession({ pool, createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET || "rainier-bnb-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 30 * 24 * 60 * 60 * 1000 },
  }));

  app.use('/uploads', express.static(uploadDir));

  // --- AUTH ---
  app.post(api.auth.login.path, async (req, res) => {
    try {
      const { username, password } = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByUsername(username);
      if (!user || !user.isActive) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      req.session.userId = user.id;
      res.json({ id: user.id, username: user.username, role: user.role, language: user.language, isActive: user.isActive });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => {
      res.json({ ok: true });
    });
  });

  app.get(api.auth.me.path, async (req, res) => {
    if (!req.session.userId) return res.json(null);
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.json(null);
    res.json({ id: user.id, username: user.username, role: user.role, language: user.language, isActive: user.isActive });
  });

  // --- USER MANAGEMENT (ADMIN) ---
  app.get(api.users.list.path, requireAdmin, async (req, res) => {
    const usersList = await storage.getUsers();
    res.json(usersList.map(u => ({ id: u.id, username: u.username, role: u.role, isActive: u.isActive, language: u.language, createdAt: u.createdAt?.toISOString() || null })));
  });

  app.post(api.users.create.path, requireAdmin, async (req, res) => {
    try {
      const input = api.users.create.input.parse(req.body);
      const existing = await storage.getUserByUsername(input.username);
      if (existing) return res.status(400).json({ message: "Username already exists" });
      const hashed = await bcrypt.hash(input.password, 10);
      const user = await storage.createUser({ username: input.username, password: hashed, role: input.role, language: input.language || "es", isActive: true });
      res.status(201).json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.put(api.users.update.path, requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    const input = api.users.update.input.parse(req.body);
    const currentUser = await storage.getUser(req.session.userId!);
    
    if (input.isActive !== undefined || input.role !== undefined || input.password !== undefined) {
      if (currentUser?.role !== "ADMIN" && req.session.userId !== id) {
        return res.status(403).json({ message: "Admin access required" });
      }
    }
    
    const updateData: any = {};
    if (input.language) updateData.language = input.language;
    if (input.isActive !== undefined && currentUser?.role === "ADMIN") updateData.isActive = input.isActive;
    if (input.role && currentUser?.role === "ADMIN") updateData.role = input.role;
    if (input.password && currentUser?.role === "ADMIN") updateData.password = await bcrypt.hash(input.password, 10);
    
    const updated = await storage.updateUser(id, updateData);
    res.json({ id: updated.id, username: updated.username, role: updated.role, isActive: updated.isActive, language: updated.language });
  });

  // --- UPLOAD ---
  app.post('/api/upload', requireAuth, upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    res.json({ url: `/uploads/${req.file.filename}` });
  });

  // --- INCOME ---
  app.get(api.income.list.path, requireAuth, async (req, res) => {
    const filters = dateRangeSchema.parse(req.query);
    res.json(await storage.getIncome(filters));
  });

  app.post(api.income.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.income.create.input.parse(req.body);
      const created = await storage.createIncome({ ...input, createdBy: req.session.userId, updatedBy: req.session.userId });
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.put(api.income.update.path, requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    const input = api.income.update.input.parse(req.body);
    const updated = await storage.updateIncome(id, { ...input, updatedBy: req.session.userId });
    res.json(updated);
  });

  app.delete(api.income.delete.path, requireAdmin, async (req, res) => {
    await storage.deleteIncome(parseInt(req.params.id));
    res.status(204).end();
  });

  // --- EXPENSES ---
  app.get(api.expenses.list.path, requireAuth, async (req, res) => {
    const filters = dateRangeSchema.parse(req.query);
    res.json(await storage.getExpenses(filters));
  });

  app.post(api.expenses.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.expenses.create.input.parse(req.body);
      const created = await storage.createExpense({ ...input, createdBy: req.session.userId, updatedBy: req.session.userId });
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.put(api.expenses.update.path, requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    const input = api.expenses.update.input.parse(req.body);
    const updated = await storage.updateExpense(id, { ...input, updatedBy: req.session.userId });
    res.json(updated);
  });

  app.delete(api.expenses.delete.path, requireAdmin, async (req, res) => {
    await storage.deleteExpense(parseInt(req.params.id));
    res.status(204).end();
  });

  // --- EXCHANGE RATES ---
  app.get(api.exchangeRates.list.path, requireAuth, async (req, res) => {
    res.json(await storage.getExchangeRates());
  });

  app.post(api.exchangeRates.create.path, requireAdmin, async (req, res) => {
    try {
      const input = api.exchangeRates.create.input.parse(req.body);
      const rate = await storage.createExchangeRate(input);
      res.status(201).json(rate);
    } catch (err) {
      return res.status(400).json({ message: "Invalid data or date already exists" });
    }
  });

  app.delete(api.exchangeRates.delete.path, requireAdmin, async (req, res) => {
    await storage.deleteExchangeRate(parseInt(req.params.id));
    res.status(204).end();
  });

  // --- OPENING BALANCES ---
  app.get(api.openingBalances.list.path, requireAuth, async (req, res) => {
    res.json(await storage.getOpeningBalances());
  });

  app.post(api.openingBalances.create.path, requireAdmin, async (req, res) => {
    const input = api.openingBalances.create.input.parse(req.body);
    const balance = await storage.createOpeningBalance(input);
    res.status(201).json(balance);
  });

  app.put(api.openingBalances.update.path, requireAdmin, async (req, res) => {
    const id = parseInt(req.params.id);
    const input = api.openingBalances.update.input.parse(req.body);
    const updated = await storage.updateOpeningBalance(id, input);
    res.json(updated);
  });

  // --- DASHBOARD ---
  app.get(api.dashboard.stats.path, requireAuth, async (req, res) => {
    const filters = dateRangeSchema.parse(req.query);
    const incomeList = await storage.getIncome(filters);
    const expenseList = await storage.getExpenses(filters);
    const openingBalancesList = await storage.getOpeningBalances();
    const rates = await storage.getExchangeRates();

    const getRate = (targetDate: string) => {
      const rate = rates.find(r => r.date === targetDate) || rates.find(r => r.date < targetDate);
      return rate ? parseFloat(rate.crcPerUsd) : null;
    };

    const convertToUsd = (amount: number, currency: string, date: string): number => {
      if (currency === 'USD') return amount;
      const rate = getRate(date);
      if (!rate) return 0;
      return amount / rate;
    };
    
    const latestRate = rates[0] ? parseFloat(rates[0].crcPerUsd) : 500;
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

    const netProfitByCurrency = { USD: incomeByCurrency.USD - expensesByCurrency.USD, CRC: incomeByCurrency.CRC - expensesByCurrency.CRC };
    const usdEquivalentNetProfit = usdEquivalentTotalIncome - usdEquivalentTotalExpense;

    const allIncome = await storage.getIncome();
    const allExpenses = await storage.getExpenses();
    
    const balances = PAYMENT_METHODS.map(method => {
      let usdAmount = 0;
      let crcAmount = 0;
      openingBalancesList.filter(ob => ob.paymentMethod === method).forEach(ob => {
        if (ob.currency === 'USD') usdAmount += parseFloat(ob.amount);
        if (ob.currency === 'CRC') crcAmount += parseFloat(ob.amount);
      });
      allIncome.filter(i => i.paymentMethod === method).forEach(i => {
        if (i.currency === 'USD') usdAmount += parseFloat(i.amount);
        if (i.currency === 'CRC') crcAmount += parseFloat(i.amount);
      });
      allExpenses.filter(e => e.paymentMethod === method).forEach(e => {
        if (e.currency === 'USD') usdAmount -= parseFloat(e.amount);
        if (e.currency === 'CRC') crcAmount -= parseFloat(e.amount);
      });
      const usdEquivalent = usdAmount + (latestRate ? crcAmount / latestRate : 0);
      return { paymentMethod: method, usdAmount, crcAmount, usdEquivalent };
    });

    res.json({ incomeByCurrency, expensesByCurrency, netProfitByCurrency, balances, usdEquivalentTotal: usdEquivalentNetProfit });
  });

  // --- SEED ---
  const existingUsers = await storage.getUsers();
  if (existingUsers.length === 0) {
    console.log("Seeding users...");
    const adminHash = await bcrypt.hash("changeMeNow123", 10);
    const staffHash = await bcrypt.hash("changeMeNow123", 10);
    await storage.createUser({ username: "admin", password: adminHash, role: "ADMIN", language: "zh", isActive: true });
    await storage.createUser({ username: "staff1", password: staffHash, role: "STAFF", language: "es", isActive: true });
    console.log("Users seeded: admin / staff1 (password: changeMeNow123)");
  }

  const existingRates = await storage.getExchangeRates();
  if (existingRates.length === 0) {
    console.log("Seeding financial data...");
    const today = new Date().toISOString().split('T')[0];
    await storage.createExchangeRate({ date: today, crcPerUsd: "500" });
    await storage.createOpeningBalance({ asOfDate: today, paymentMethod: "Cash", currency: "USD", amount: "1000" });
    await storage.createOpeningBalance({ asOfDate: today, paymentMethod: "Cash", currency: "CRC", amount: "50000" });
    await storage.createIncome({ date: today, roomNumber: "101", channel: "Airbnb", nights: 2, amount: "200", currency: "USD", paymentMethod: "CreditCard", note: "Guest: John Doe" });
    await storage.createExpense({ date: today, category: "Groceries", vendor: "Supermercado", description: "Breakfast supplies", amount: "15000", currency: "CRC", paymentMethod: "Cash", note: "Eggs, bread, milk" });
    console.log("Seeding complete.");
  }

  return httpServer;
}
