import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { 
  hashPassword, 
  comparePassword, 
  generateToken, 
  authenticateToken 
} from "./auth";
import { startCronJobs } from "./cron";
import { format, startOfMonth, endOfMonth, subDays } from "date-fns";

async function seedDatabase() {
  const existingUsers = await storage.getAllUsersWithSettings();
  if (existingUsers.length === 0) {
    console.log("Seeding database...");
    const hashedPassword = await hashPassword("password123");
    const demoUser = await storage.createUser({
      email: "demo@example.com",
      password: hashedPassword,
      name: "Demo User"
    });
    
    await storage.createSettings({ 
      userId: demoUser.id, 
      monthlyTarget: 12, 
      remindersEnabled: true 
    });

    // Create some attendance history
    const today = new Date();
    // Add 5 days of history
    for (let i = 1; i <= 5; i++) {
      const d = subDays(today, i);
      await storage.createAttendance({
        userId: demoUser.id,
        date: format(d, 'yyyy-MM-dd'),
        time: "09:00:00",
        source: "WEB"
      });
    }
    console.log("Database seeded with demo user (demo@example.com / password123)");
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === AUTH ===
  
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      
      const existing = await storage.getUserByEmail(input.email);
      if (existing) {
        return res.status(409).json({ message: "Email already registered" });
      }

      const hashedPassword = await hashPassword(input.password);
      const user = await storage.createUser({
        ...input,
        password: hashedPassword,
      });

      // Create default settings
      await storage.createSettings({ userId: user.id, monthlyTarget: 12, remindersEnabled: true });

      const token = generateToken(user);
      res.status(201).json({ user, token });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const input = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByEmail(input.email);
      
      if (!user || !(await comparePassword(input.password, user.password))) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = generateToken(user);
      res.status(200).json({ user, token });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input" });
      }
      throw err;
    }
  });

  app.get(api.auth.me.path, authenticateToken, async (req, res) => {
    const userId = (req as any).user.id;
    const user = await storage.getUser(userId);
    if (!user) return res.sendStatus(401);
    res.json(user);
  });

  // === ATTENDANCE ===

  app.post(api.attendance.checkIn.path, authenticateToken, async (req, res) => {
    const userId = (req as any).user.id;
    try {
      const input = api.attendance.checkIn.input.parse(req.body);
      const now = new Date();
      
      const dateStr = input?.date || format(now, 'yyyy-MM-dd');
      const timeStr = input?.time || format(now, 'HH:mm:ss');

      // Check if already checked in on that specific date
      const existing = await storage.getAttendanceByDate(userId, dateStr);
      if (existing) {
        return res.status(400).json({ message: `You have already checked in for ${dateStr}.` });
      }

      const attendance = await storage.createAttendance({
        userId,
        date: dateStr,
        time: timeStr,
        source: input?.date ? "MANUAL" : "WEB"
      });

      res.status(201).json({ attendance, message: "Check-in successful!" });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input" });
      }
      throw err;
    }
  });

  app.get(api.attendance.monthStats.path, authenticateToken, async (req, res) => {
    const userId = (req as any).user.id;
    const now = new Date();
    const start = format(startOfMonth(now), 'yyyy-MM-dd');
    const end = format(endOfMonth(now), 'yyyy-MM-dd');

    const attendanceList = await storage.getAttendanceForMonth(userId, start, end);
    const settings = await storage.getSettings(userId);
    const target = settings?.monthlyTarget || 12;

    const current = attendanceList.length;
    const remaining = Math.max(0, target - current);
    const progressPercentage = Math.min(100, Math.round((current / target) * 100));
    const compliance = current >= target ? "Completed" : "Pending";

    res.json({
      current,
      target,
      remaining,
      compliance,
      progressPercentage
    });
  });

  app.get(api.attendance.history.path, authenticateToken, async (req, res) => {
    const userId = (req as any).user.id;
    const history = await storage.getAttendanceHistory(userId);
    res.json({ history });
  });

  // === SETTINGS ===

  app.get(api.settings.get.path, authenticateToken, async (req, res) => {
    const userId = (req as any).user.id;
    let settings = await storage.getSettings(userId);
    if (!settings) {
      settings = await storage.createSettings({ userId, monthlyTarget: 12, remindersEnabled: true });
    }
    res.json(settings);
  });

  app.put(api.settings.update.path, authenticateToken, async (req, res) => {
    const userId = (req as any).user.id;
    try {
      const input = api.settings.update.input.parse(req.body);
      const settings = await storage.updateSettings(userId, input);
      res.json(settings);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input" });
      }
      throw err;
    }
  });

  // Start Cron Jobs
  startCronJobs();
  
  // Seed Database
  seedDatabase().catch(console.error);

  return httpServer;
}
