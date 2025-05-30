import {
  users,
  devices,
  configurations,
  packages,
  deployments,
  activities,
  aiAgents,
  aiTasks,
  aiNotifications,
  type User,
  type UpsertUser,
  type Device,
  type InsertDevice,
  type Configuration,
  type InsertConfiguration,
  type Package,
  type InsertPackage,
  type Deployment,
  type InsertDeployment,
  type Activity,
  type InsertActivity,
  type AiAgent,
  type InsertAiAgent,
  type AiTask,
  type InsertAiTask,
  type AiNotification,
  type InsertAiNotification,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Device operations
  getDevices(userId: string): Promise<Device[]>;
  getDevice(id: number): Promise<Device | undefined>;
  createDevice(device: InsertDevice): Promise<Device>;
  updateDevice(id: number, updates: Partial<InsertDevice>): Promise<Device>;
  updateDeviceStatus(id: number, status: string, lastSeen?: Date): Promise<Device>;
  deleteDevice(id: number): Promise<void>;

  // Configuration operations
  getConfigurations(userId: string): Promise<Configuration[]>;
  getConfiguration(id: number): Promise<Configuration | undefined>;
  createConfiguration(config: InsertConfiguration): Promise<Configuration>;
  updateConfiguration(id: number, updates: Partial<InsertConfiguration>): Promise<Configuration>;
  deleteConfiguration(id: number): Promise<void>;

  // Package operations
  getPackages(): Promise<Package[]>;
  getPackage(id: number): Promise<Package | undefined>;
  createPackage(pkg: InsertPackage): Promise<Package>;
  updatePackage(id: number, updates: Partial<InsertPackage>): Promise<Package>;

  // Deployment operations
  getDeployments(userId: string): Promise<Deployment[]>;
  getDeviceDeployments(deviceId: number): Promise<Deployment[]>;
  createDeployment(deployment: InsertDeployment): Promise<Deployment>;
  updateDeployment(id: number, updates: Partial<InsertDeployment>): Promise<Deployment>;

  // Activity operations
  getActivities(userId: string, limit?: number): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;

  // Dashboard stats
  getDashboardStats(userId: string): Promise<{
    totalDevices: number;
    onlineDevices: number;
    configurations: number;
    packages: number;
    pendingDeployments: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Device operations
  async getDevices(userId: string): Promise<Device[]> {
    return db.select().from(devices).where(eq(devices.userId, userId)).orderBy(desc(devices.lastSeen));
  }

  async getDevice(id: number): Promise<Device | undefined> {
    const [device] = await db.select().from(devices).where(eq(devices.id, id));
    return device;
  }

  async createDevice(device: InsertDevice): Promise<Device> {
    const [newDevice] = await db.insert(devices).values(device).returning();
    return newDevice;
  }

  async updateDevice(id: number, updates: Partial<InsertDevice>): Promise<Device> {
    const [updatedDevice] = await db
      .update(devices)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(devices.id, id))
      .returning();
    return updatedDevice;
  }

  async updateDeviceStatus(id: number, status: string, lastSeen?: Date): Promise<Device> {
    const updateData: any = { status, updatedAt: new Date() };
    if (lastSeen) {
      updateData.lastSeen = lastSeen;
    }
    if (status === "online") {
      updateData.lastSync = new Date();
    }

    const [updatedDevice] = await db
      .update(devices)
      .set(updateData)
      .where(eq(devices.id, id))
      .returning();
    return updatedDevice;
  }

  async deleteDevice(id: number): Promise<void> {
    await db.delete(devices).where(eq(devices.id, id));
  }

  // Configuration operations
  async getConfigurations(userId: string): Promise<Configuration[]> {
    return db.select().from(configurations).where(eq(configurations.userId, userId)).orderBy(desc(configurations.updatedAt));
  }

  async getConfiguration(id: number): Promise<Configuration | undefined> {
    const [config] = await db.select().from(configurations).where(eq(configurations.id, id));
    return config;
  }

  async createConfiguration(config: InsertConfiguration): Promise<Configuration> {
    const [newConfig] = await db.insert(configurations).values(config).returning();
    return newConfig;
  }

  async updateConfiguration(id: number, updates: Partial<InsertConfiguration>): Promise<Configuration> {
    const [updatedConfig] = await db
      .update(configurations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(configurations.id, id))
      .returning();
    return updatedConfig;
  }

  async deleteConfiguration(id: number): Promise<void> {
    await db.delete(configurations).where(eq(configurations.id, id));
  }

  // Package operations
  async getPackages(): Promise<Package[]> {
    return db.select().from(packages).where(eq(packages.isActive, true)).orderBy(packages.name);
  }

  async getPackage(id: number): Promise<Package | undefined> {
    const [pkg] = await db.select().from(packages).where(eq(packages.id, id));
    return pkg;
  }

  async createPackage(pkg: InsertPackage): Promise<Package> {
    const [newPackage] = await db.insert(packages).values(pkg).returning();
    return newPackage;
  }

  async updatePackage(id: number, updates: Partial<InsertPackage>): Promise<Package> {
    const [updatedPackage] = await db
      .update(packages)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(packages.id, id))
      .returning();
    return updatedPackage;
  }

  // Deployment operations
  async getDeployments(userId: string): Promise<Deployment[]> {
    return db
      .select()
      .from(deployments)
      .innerJoin(devices, eq(deployments.deviceId, devices.id))
      .where(eq(devices.userId, userId))
      .orderBy(desc(deployments.createdAt));
  }

  async getDeviceDeployments(deviceId: number): Promise<Deployment[]> {
    return db.select().from(deployments).where(eq(deployments.deviceId, deviceId)).orderBy(desc(deployments.createdAt));
  }

  async createDeployment(deployment: InsertDeployment): Promise<Deployment> {
    const [newDeployment] = await db.insert(deployments).values(deployment).returning();
    return newDeployment;
  }

  async updateDeployment(id: number, updates: Partial<InsertDeployment>): Promise<Deployment> {
    const [updatedDeployment] = await db
      .update(deployments)
      .set(updates)
      .where(eq(deployments.id, id))
      .returning();
    return updatedDeployment;
  }

  // Activity operations
  async getActivities(userId: string, limit = 20): Promise<Activity[]> {
    return db
      .select()
      .from(activities)
      .where(eq(activities.userId, userId))
      .orderBy(desc(activities.createdAt))
      .limit(limit);
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    const [newActivity] = await db.insert(activities).values(activity).returning();
    return newActivity;
  }

  // Dashboard stats
  async getDashboardStats(userId: string): Promise<{
    totalDevices: number;
    onlineDevices: number;
    configurations: number;
    packages: number;
    pendingDeployments: number;
  }> {
    const [totalDevicesResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(devices)
      .where(eq(devices.userId, userId));

    const [onlineDevicesResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(devices)
      .where(and(eq(devices.userId, userId), eq(devices.status, "online")));

    const [configurationsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(configurations)
      .where(eq(configurations.userId, userId));

    const [packagesResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(packages)
      .where(eq(packages.isActive, true));

    const [pendingDeploymentsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(deployments)
      .innerJoin(devices, eq(deployments.deviceId, devices.id))
      .where(
        and(
          eq(devices.userId, userId),
          or(eq(deployments.status, "pending"), eq(deployments.status, "in_progress"))
        )
      );

    return {
      totalDevices: totalDevicesResult.count,
      onlineDevices: onlineDevicesResult.count,
      configurations: configurationsResult.count,
      packages: packagesResult.count,
      pendingDeployments: pendingDeploymentsResult.count,
    };
  }
}

export const storage = new DatabaseStorage();
