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
  type InstallationAgent,
  type InsertInstallationAgent,
  type InstallationJob,
  type InsertInstallationJob,
  installationAgents,
  installationJobs,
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

  // AI Agent operations
  getAiAgents(userId: string): Promise<AiAgent[]>;
  getAiAgent(id: number): Promise<AiAgent | undefined>;
  createAiAgent(agent: InsertAiAgent): Promise<AiAgent>;
  updateAiAgent(id: number, updates: Partial<InsertAiAgent>): Promise<AiAgent>;
  deleteAiAgent(id: number): Promise<void>;

  // AI Task operations
  getAiTasks(userId: string): Promise<AiTask[]>;
  getAiTask(id: number): Promise<AiTask | undefined>;
  createAiTask(task: InsertAiTask): Promise<AiTask>;
  updateAiTask(id: number, updates: Partial<InsertAiTask>): Promise<AiTask>;

  // AI Notification operations
  getAiNotifications(userId: string): Promise<AiNotification[]>;
  getAiNotification(id: number): Promise<AiNotification | undefined>;
  createAiNotification(notification: InsertAiNotification): Promise<AiNotification>;
  updateAiNotification(id: number, updates: Partial<InsertAiNotification>): Promise<AiNotification>;
  deleteAiNotification(id: number): Promise<void>;

  // Installation Agent operations
  getInstallationAgents(userId: string): Promise<InstallationAgent[]>;
  getInstallationAgent(id: string): Promise<InstallationAgent | undefined>;
  createInstallationAgent(agent: InsertInstallationAgent): Promise<InstallationAgent>;
  updateInstallationAgent(id: string, updates: Partial<InsertInstallationAgent>): Promise<InstallationAgent>;
  deleteInstallationAgent(id: string): Promise<void>;

  // Installation Job operations
  getInstallationJobs(userId: string): Promise<InstallationJob[]>;
  getAgentJobs(agentId: string): Promise<InstallationJob[]>;
  createInstallationJob(job: InsertInstallationJob): Promise<InstallationJob>;
  updateInstallationJob(id: string, updates: Partial<InsertInstallationJob>): Promise<InstallationJob>;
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
    const results = await db
      .select({
        id: deployments.id,
        deviceId: deployments.deviceId,
        configurationId: deployments.configurationId,
        status: deployments.status,
        startedAt: deployments.startedAt,
        completedAt: deployments.completedAt,
        errorMessage: deployments.errorMessage,
        deploymentLog: deployments.deploymentLog,
        createdAt: deployments.createdAt,
      })
      .from(deployments)
      .innerJoin(devices, eq(deployments.deviceId, devices.id))
      .where(eq(devices.userId, userId))
      .orderBy(desc(deployments.createdAt));
    return results;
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

  // AI Agent operations
  async getAiAgents(userId: string): Promise<AiAgent[]> {
    return await db.select().from(aiAgents).where(eq(aiAgents.userId, userId)).orderBy(desc(aiAgents.createdAt));
  }

  async getAiAgent(id: number): Promise<AiAgent | undefined> {
    const [agent] = await db.select().from(aiAgents).where(eq(aiAgents.id, id));
    return agent;
  }

  async createAiAgent(agent: InsertAiAgent): Promise<AiAgent> {
    const [newAgent] = await db.insert(aiAgents).values(agent).returning();
    return newAgent;
  }

  async updateAiAgent(id: number, updates: Partial<InsertAiAgent>): Promise<AiAgent> {
    const [updatedAgent] = await db
      .update(aiAgents)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(aiAgents.id, id))
      .returning();
    return updatedAgent;
  }

  async deleteAiAgent(id: number): Promise<void> {
    await db.delete(aiAgents).where(eq(aiAgents.id, id));
  }

  // AI Task operations
  async getAiTasks(userId: string): Promise<AiTask[]> {
    return await db.select().from(aiTasks).where(eq(aiTasks.userId, userId)).orderBy(desc(aiTasks.createdAt));
  }

  async getAiTask(id: number): Promise<AiTask | undefined> {
    const [task] = await db.select().from(aiTasks).where(eq(aiTasks.id, id));
    return task;
  }

  async createAiTask(task: InsertAiTask): Promise<AiTask> {
    const [newTask] = await db.insert(aiTasks).values(task).returning();
    return newTask;
  }

  async updateAiTask(id: number, updates: Partial<InsertAiTask>): Promise<AiTask> {
    const [updatedTask] = await db
      .update(aiTasks)
      .set(updates)
      .where(eq(aiTasks.id, id))
      .returning();
    return updatedTask;
  }

  // AI Notification operations
  async getAiNotifications(userId: string): Promise<AiNotification[]> {
    return await db.select().from(aiNotifications).where(eq(aiNotifications.userId, userId)).orderBy(desc(aiNotifications.createdAt));
  }

  async getAiNotification(id: number): Promise<AiNotification | undefined> {
    const [notification] = await db.select().from(aiNotifications).where(eq(aiNotifications.id, id));
    return notification;
  }

  async createAiNotification(notification: InsertAiNotification): Promise<AiNotification> {
    const [newNotification] = await db.insert(aiNotifications).values(notification).returning();
    return newNotification;
  }

  async updateAiNotification(id: number, updates: Partial<InsertAiNotification>): Promise<AiNotification> {
    const [updatedNotification] = await db
      .update(aiNotifications)
      .set(updates)
      .where(eq(aiNotifications.id, id))
      .returning();
    return updatedNotification;
  }

  async deleteAiNotification(id: number): Promise<void> {
    await db.delete(aiNotifications).where(eq(aiNotifications.id, id));
  }

  // Installation Agent operations
  async getInstallationAgents(userId: string): Promise<InstallationAgent[]> {
    return db.select().from(installationAgents).where(eq(installationAgents.userId, userId)).orderBy(desc(installationAgents.lastActivity));
  }

  async getInstallationAgent(id: string): Promise<InstallationAgent | undefined> {
    const [agent] = await db.select().from(installationAgents).where(eq(installationAgents.id, id));
    return agent;
  }

  async createInstallationAgent(agent: InsertInstallationAgent): Promise<InstallationAgent> {
    const [newAgent] = await db.insert(installationAgents).values(agent).returning();
    return newAgent;
  }

  async updateInstallationAgent(id: string, updates: Partial<InsertInstallationAgent>): Promise<InstallationAgent> {
    const [updatedAgent] = await db
      .update(installationAgents)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(installationAgents.id, id))
      .returning();
    return updatedAgent;
  }

  async deleteInstallationAgent(id: string): Promise<void> {
    await db.delete(installationAgents).where(eq(installationAgents.id, id));
  }

  // Installation Job operations
  async getInstallationJobs(userId: string): Promise<InstallationJob[]> {
    return db.select().from(installationJobs).where(eq(installationJobs.userId, userId)).orderBy(desc(installationJobs.createdAt));
  }

  async getAgentJobs(agentId: string): Promise<InstallationJob[]> {
    return db.select().from(installationJobs).where(eq(installationJobs.agentId, agentId)).orderBy(desc(installationJobs.createdAt));
  }

  async createInstallationJob(job: InsertInstallationJob): Promise<InstallationJob> {
    const [newJob] = await db.insert(installationJobs).values(job).returning();
    return newJob;
  }

  async updateInstallationJob(id: string, updates: Partial<InsertInstallationJob>): Promise<InstallationJob> {
    const [updatedJob] = await db
      .update(installationJobs)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(installationJobs.id, id))
      .returning();
    return updatedJob;
  }
}

export const storage = new DatabaseStorage();