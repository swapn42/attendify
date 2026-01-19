import { db } from "./db";
import { 
  users, attendance, settings,
  type User, type InsertUser, 
  type Attendance, type InsertAttendance,
  type Settings, type InsertSettings
} from "@shared/schema";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";

export interface IStorage {
  // User
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Attendance
  createAttendance(att: InsertAttendance): Promise<Attendance>;
  getAttendanceByDate(userId: number, date: string): Promise<Attendance | undefined>;
  getAttendanceHistory(userId: number): Promise<Attendance[]>;
  getAttendanceForMonth(userId: number, startStr: string, endStr: string): Promise<Attendance[]>;
  
  // Settings
  getSettings(userId: number): Promise<Settings | undefined>;
  createSettings(settings: InsertSettings): Promise<Settings>;
  updateSettings(userId: number, updates: Partial<InsertSettings>): Promise<Settings>;
  
  // For Cron
  getAllUsersWithSettings(): Promise<(User & { settings: Settings })[]>;
}

export class DatabaseStorage implements IStorage {
  // User
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Attendance
  async createAttendance(insertAtt: InsertAttendance): Promise<Attendance> {
    const [att] = await db.insert(attendance).values(insertAtt).returning();
    return att;
  }

  async getAttendanceByDate(userId: number, date: string): Promise<Attendance | undefined> {
    const [att] = await db.select()
      .from(attendance)
      .where(and(
        eq(attendance.userId, userId),
        eq(attendance.date, date)
      ));
    return att;
  }

  async getAttendanceHistory(userId: number): Promise<Attendance[]> {
    return await db.select()
      .from(attendance)
      .where(eq(attendance.userId, userId))
      .orderBy(desc(attendance.date), desc(attendance.time));
  }

  async getAttendanceForMonth(userId: number, startStr: string, endStr: string): Promise<Attendance[]> {
    // date is stored as string YYYY-MM-DD
    return await db.select()
      .from(attendance)
      .where(and(
        eq(attendance.userId, userId),
        gte(attendance.date, startStr),
        lte(attendance.date, endStr)
      ));
  }

  // Settings
  async getSettings(userId: number): Promise<Settings | undefined> {
    const [setting] = await db.select().from(settings).where(eq(settings.userId, userId));
    return setting;
  }

  async createSettings(insertSetting: InsertSettings): Promise<Settings> {
    const [setting] = await db.insert(settings).values(insertSetting).returning();
    return setting;
  }

  async updateSettings(userId: number, updates: Partial<InsertSettings>): Promise<Settings> {
    const [setting] = await db.update(settings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(settings.userId, userId))
      .returning();
    return setting;
  }

  async getAllUsersWithSettings(): Promise<(User & { settings: Settings })[]> {
    const rows = await db.select({
      user: users,
      settings: settings
    })
    .from(users)
    .innerJoin(settings, eq(users.id, settings.userId));
    
    return rows.map(r => ({ ...r.user, settings: r.settings }));
  }
}

export const storage = new DatabaseStorage();
