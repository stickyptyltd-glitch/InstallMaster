import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  boolean,
  integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Devices table
export const devices = pgTable("devices", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  name: varchar("name").notNull(),
  hostname: varchar("hostname"),
  osType: varchar("os_type").notNull(), // windows, macos, linux
  osVersion: varchar("os_version"),
  status: varchar("status").notNull().default("offline"), // online, offline, syncing, updating
  lastSeen: timestamp("last_seen"),
  lastSync: timestamp("last_sync"),
  ipAddress: varchar("ip_address"),
  macAddress: varchar("mac_address"),
  deviceInfo: jsonb("device_info"), // Hardware specs, installed software, etc.
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Configurations table (git-like versioning)
export const configurations = pgTable("configurations", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  version: varchar("version").notNull(),
  status: varchar("status").notNull().default("draft"), // draft, active, archived
  configData: jsonb("config_data").notNull(), // Packages, settings, etc.
  parentConfigId: integer("parent_config_id").references(() => configurations.id),
  authorId: varchar("author_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Packages table
export const packages = pgTable("packages", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull().unique(),
  displayName: varchar("display_name").notNull(),
  description: text("description"),
  version: varchar("version").notNull(),
  category: varchar("category"), // development, productivity, security, etc.
  platform: varchar("platform").notNull(), // windows, macos, linux, cross-platform
  downloadUrl: varchar("download_url"),
  installCommand: text("install_command"),
  uninstallCommand: text("uninstall_command"),
  checkCommand: text("check_command"),
  metadata: jsonb("metadata"), // Additional package info
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Device deployments table
export const deployments = pgTable("deployments", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  configurationId: integer("configuration_id").references(() => configurations.id).notNull(),
  status: varchar("status").notNull().default("pending"), // pending, in_progress, completed, failed
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
  deploymentLog: text("deployment_log"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Activity log table
export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  deviceId: integer("device_id").references(() => devices.id),
  configurationId: integer("configuration_id").references(() => configurations.id),
  type: varchar("type").notNull(), // device_online, device_offline, config_deployed, etc.
  description: text("description").notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  devices: many(devices),
  configurations: many(configurations),
  activities: many(activities),
}));

export const devicesRelations = relations(devices, ({ one, many }) => ({
  user: one(users, {
    fields: [devices.userId],
    references: [users.id],
  }),
  deployments: many(deployments),
  activities: many(activities),
}));

export const configurationsRelations = relations(configurations, ({ one, many }) => ({
  user: one(users, {
    fields: [configurations.userId],
    references: [users.id],
  }),
  author: one(users, {
    fields: [configurations.authorId],
    references: [users.id],
  }),
  parentConfig: one(configurations, {
    fields: [configurations.parentConfigId],
    references: [configurations.id],
  }),
  childConfigs: many(configurations),
  deployments: many(deployments),
  activities: many(activities),
}));

export const deploymentsRelations = relations(deployments, ({ one }) => ({
  device: one(devices, {
    fields: [deployments.deviceId],
    references: [devices.id],
  }),
  configuration: one(configurations, {
    fields: [deployments.configurationId],
    references: [configurations.id],
  }),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  user: one(users, {
    fields: [activities.userId],
    references: [users.id],
  }),
  device: one(devices, {
    fields: [activities.deviceId],
    references: [devices.id],
  }),
  configuration: one(configurations, {
    fields: [activities.configurationId],
    references: [configurations.id],
  }),
}));

// Insert schemas
export const insertDeviceSchema = createInsertSchema(devices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertConfigurationSchema = createInsertSchema(configurations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPackageSchema = createInsertSchema(packages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDeploymentSchema = createInsertSchema(deployments).omit({
  id: true,
  createdAt: true,
});

export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Device = typeof devices.$inferSelect;
export type InsertDevice = z.infer<typeof insertDeviceSchema>;
export type Configuration = typeof configurations.$inferSelect;
export type InsertConfiguration = z.infer<typeof insertConfigurationSchema>;
export type Package = typeof packages.$inferSelect;
export type InsertPackage = z.infer<typeof insertPackageSchema>;
export type Deployment = typeof deployments.$inferSelect;
export type InsertDeployment = z.infer<typeof insertDeploymentSchema>;
export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;
