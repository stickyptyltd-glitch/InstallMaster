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
  parentConfigId: integer("parent_config_id"),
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

// AI Agents table for personal device management
export const aiAgents = pgTable("ai_agents", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  name: varchar("name").notNull(),
  agentType: varchar("agent_type").notNull(), // software_installer, security_monitor, bug_fixer, system_optimizer
  status: varchar("status").notNull().default("active"), // active, paused, offline
  capabilities: jsonb("capabilities").notNull(), // List of what this agent can do
  lastActivity: timestamp("last_activity"),
  totalTasks: integer("total_tasks").default(0),
  successfulTasks: integer("successful_tasks").default(0),
  settings: jsonb("settings"), // Agent-specific configuration
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// AI Tasks table for tracking agent actions
export const aiTasks = pgTable("ai_tasks", {
  id: serial("id").primaryKey(),
  agentId: integer("agent_id").references(() => aiAgents.id).notNull(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  taskType: varchar("task_type").notNull(), // install_software, fix_bug, block_intrusion, optimize_system
  priority: varchar("priority").notNull().default("medium"), // low, medium, high, critical
  status: varchar("status").notNull().default("pending"), // pending, in_progress, completed, failed
  description: text("description").notNull(),
  targetSoftware: varchar("target_software"), // Software being installed/fixed
  threatDetails: jsonb("threat_details"), // Security threat information
  progress: integer("progress").default(0), // 0-100 percentage
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
  logs: text("logs"),
  result: jsonb("result"), // Task outcome details
  notificationSent: boolean("notification_sent").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// AI Notifications table for important alerts
export const aiNotifications = pgTable("ai_notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  deviceId: integer("device_id").references(() => devices.id),
  agentId: integer("agent_id").references(() => aiAgents.id),
  taskId: integer("task_id").references(() => aiTasks.id),
  type: varchar("type").notNull(), // security_alert, task_completed, system_issue, optimization_suggestion
  severity: varchar("severity").notNull(), // info, warning, error, critical
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  actionRequired: boolean("action_required").default(false),
  isRead: boolean("is_read").default(false),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Security events table for intrusion detection
export const securityEvents = pgTable("security_events", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  eventType: varchar("event_type").notNull(), // motion_detected, unauthorized_access, failed_login, camera_triggered
  severity: varchar("severity").notNull(), // low, medium, high, critical
  location: varchar("location"), // Physical location or room
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  photoPath: varchar("photo_path"), // Path to captured photo
  videoPath: varchar("video_path"), // Path to motion capture video
  fingerprint: varchar("fingerprint"), // Device fingerprint
  attempts: integer("attempts").default(1),
  blocked: boolean("blocked").default(false),
  motionData: jsonb("motion_data"), // Motion sensor readings
  cameraData: jsonb("camera_data"), // Camera metadata (resolution, timestamp, etc.)
  geoLocation: jsonb("geo_location"), // GPS coordinates if available
  metadata: jsonb("metadata"), // Additional event data
  createdAt: timestamp("created_at").defaultNow(),
});

// Security settings table for device-specific configurations
export const securitySettings = pgTable("security_settings", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  intrusionDetection: boolean("intrusion_detection").default(false),
  motionDetection: boolean("motion_detection").default(false),
  photoCapture: boolean("photo_capture").default(false),
  videoRecording: boolean("video_recording").default(false),
  realTimeNotifications: boolean("real_time_notifications").default(true),
  lockOnIntrusion: boolean("lock_on_intrusion").default(false),
  maxFailedAttempts: integer("max_failed_attempts").default(3),
  motionSensitivity: varchar("motion_sensitivity").default("medium"), // low, medium, high
  cameraQuality: varchar("camera_quality").default("720p"), // 480p, 720p, 1080p, 4k
  notificationMethods: jsonb("notification_methods").default('["app", "email"]'),
  trustedIPs: jsonb("trusted_ips").default('[]'),
  trustedFingerprints: jsonb("trusted_fingerprints").default('[]'),
  allowedTimeRanges: jsonb("allowed_time_ranges").default('[]'), // Time-based access control
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Team collaboration table
export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  description: text("description"),
  ownerId: varchar("owner_id").references(() => users.id).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Team members table
export const teamMembers = pgTable("team_members", {
  id: serial("id").primaryKey(),
  teamId: integer("team_id").references(() => teams.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  role: varchar("role").notNull().default("member"), // owner, admin, member, viewer
  permissions: jsonb("permissions"), // Custom permissions array
  joinedAt: timestamp("joined_at").defaultNow(),
});

// Investigation cases table for security incidents
export const investigations = pgTable("investigations", {
  id: serial("id").primaryKey(),
  caseNumber: varchar("case_number").notNull().unique(),
  title: varchar("title").notNull(),
  description: text("description"),
  severity: varchar("severity").notNull(), // low, medium, high, critical
  status: varchar("status").notNull().default("open"), // open, investigating, resolved, closed
  assigneeId: varchar("assignee_id").references(() => users.id),
  teamId: integer("team_id").references(() => teams.id),
  deviceId: integer("device_id").references(() => devices.id),
  incidentType: varchar("incident_type").notNull(), // security_breach, malware, unauthorized_access, data_loss
  evidenceCount: integer("evidence_count").default(0),
  findings: text("findings"),
  resolution: text("resolution"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  closedAt: timestamp("closed_at"),
});

// Evidence collection table
export const evidence = pgTable("evidence", {
  id: serial("id").primaryKey(),
  investigationId: integer("investigation_id").references(() => investigations.id).notNull(),
  collectedBy: varchar("collected_by").references(() => users.id).notNull(),
  evidenceType: varchar("evidence_type").notNull(), // log_file, screenshot, network_trace, file_hash, memory_dump
  description: text("description").notNull(),
  filePath: varchar("file_path"),
  fileHash: varchar("file_hash"),
  metadata: jsonb("metadata"), // File size, timestamps, etc.
  isSecure: boolean("is_secure").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Software installation agents table
export const installationAgents = pgTable("installation_agents", {
  id: varchar("id").primaryKey(),
  name: varchar("name").notNull(),
  platform: varchar("platform").notNull(), // windows, macos, linux, android, ios
  userId: varchar("user_id").references(() => users.id).notNull(),
  status: varchar("status").notNull().default("idle"), // active, paused, error, idle
  capabilities: jsonb("capabilities").default('[]'),
  currentTaskId: varchar("current_task_id"),
  statistics: jsonb("statistics").default('{"packagesInstalled": 0, "successRate": 100, "averageInstallTime": 0}'),
  configuration: jsonb("configuration").default('{"autoInstall": true, "retryAttempts": 3, "installTimeout": 1800, "allowBetaPackages": false, "packageSources": []}'),
  lastActivity: timestamp("last_activity").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Installation jobs table
export const installationJobs = pgTable("installation_jobs", {
  id: varchar("id").primaryKey(),
  packageName: varchar("package_name").notNull(),
  platform: varchar("platform").notNull(),
  deviceId: integer("device_id").references(() => devices.id).notNull(),
  agentId: varchar("agent_id").references(() => installationAgents.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  status: varchar("status").notNull().default("queued"), // queued, in_progress, completed, failed
  progress: integer("progress").default(0),
  logs: jsonb("logs").default('[]'),
  metadata: jsonb("metadata"), // Installation details, package info, etc.
  startTime: timestamp("start_time"),
  endTime: timestamp("end_time"),
  estimatedCompletion: timestamp("estimated_completion"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  devices: many(devices),
  configurations: many(configurations),
  activities: many(activities),
  aiAgents: many(aiAgents),
  installationAgents: many(installationAgents),
  installationJobs: many(installationJobs),
  aiTasks: many(aiTasks),
  aiNotifications: many(aiNotifications),
  ownedTeams: many(teams),
  teamMemberships: many(teamMembers),
  assignedInvestigations: many(investigations),
  collectedEvidence: many(evidence),
}));

export const devicesRelations = relations(devices, ({ one, many }) => ({
  user: one(users, {
    fields: [devices.userId],
    references: [users.id],
  }),
  deployments: many(deployments),
  activities: many(activities),
  aiAgents: many(aiAgents),
  aiTasks: many(aiTasks),
  aiNotifications: many(aiNotifications),
  securityEvents: many(securityEvents),
  securitySettings: many(securitySettings),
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

export const aiAgentsRelations = relations(aiAgents, ({ one, many }) => ({
  user: one(users, {
    fields: [aiAgents.userId],
    references: [users.id],
  }),
  device: one(devices, {
    fields: [aiAgents.deviceId],
    references: [devices.id],
  }),
  tasks: many(aiTasks),
  notifications: many(aiNotifications),
}));

export const aiTasksRelations = relations(aiTasks, ({ one, many }) => ({
  user: one(users, {
    fields: [aiTasks.userId],
    references: [users.id],
  }),
  device: one(devices, {
    fields: [aiTasks.deviceId],
    references: [devices.id],
  }),
  agent: one(aiAgents, {
    fields: [aiTasks.agentId],
    references: [aiAgents.id],
  }),
  notifications: many(aiNotifications),
}));

export const aiNotificationsRelations = relations(aiNotifications, ({ one }) => ({
  user: one(users, {
    fields: [aiNotifications.userId],
    references: [users.id],
  }),
  device: one(devices, {
    fields: [aiNotifications.deviceId],
    references: [devices.id],
  }),
  agent: one(aiAgents, {
    fields: [aiNotifications.agentId],
    references: [aiAgents.id],
  }),
  task: one(aiTasks, {
    fields: [aiNotifications.taskId],
    references: [aiTasks.id],
  }),
}));

export const teamsRelations = relations(teams, ({ one, many }) => ({
  owner: one(users, {
    fields: [teams.ownerId],
    references: [users.id],
  }),
  members: many(teamMembers),
  investigations: many(investigations),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  team: one(teams, {
    fields: [teamMembers.teamId],
    references: [teams.id],
  }),
  user: one(users, {
    fields: [teamMembers.userId],
    references: [users.id],
  }),
}));

export const investigationsRelations = relations(investigations, ({ one, many }) => ({
  assignee: one(users, {
    fields: [investigations.assigneeId],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [investigations.teamId],
    references: [teams.id],
  }),
  device: one(devices, {
    fields: [investigations.deviceId],
    references: [devices.id],
  }),
  evidence: many(evidence),
}));

export const evidenceRelations = relations(evidence, ({ one }) => ({
  investigation: one(investigations, {
    fields: [evidence.investigationId],
    references: [investigations.id],
  }),
  collector: one(users, {
    fields: [evidence.collectedBy],
    references: [users.id],
  }),
}));

export const securityEventsRelations = relations(securityEvents, ({ one }) => ({
  device: one(devices, {
    fields: [securityEvents.deviceId],
    references: [devices.id],
  }),
  user: one(users, {
    fields: [securityEvents.userId],
    references: [users.id],
  }),
}));

export const securitySettingsRelations = relations(securitySettings, ({ one }) => ({
  device: one(devices, {
    fields: [securitySettings.deviceId],
    references: [devices.id],
  }),
  user: one(users, {
    fields: [securitySettings.userId],
    references: [users.id],
  }),
}));

export const installationAgentsRelations = relations(installationAgents, ({ one, many }) => ({
  user: one(users, {
    fields: [installationAgents.userId],
    references: [users.id],
  }),
  jobs: many(installationJobs),
}));

export const installationJobsRelations = relations(installationJobs, ({ one }) => ({
  user: one(users, {
    fields: [installationJobs.userId],
    references: [users.id],
  }),
  device: one(devices, {
    fields: [installationJobs.deviceId],
    references: [devices.id],
  }),
  agent: one(installationAgents, {
    fields: [installationJobs.agentId],
    references: [installationAgents.id],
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

export const insertAiAgentSchema = createInsertSchema(aiAgents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAiTaskSchema = createInsertSchema(aiTasks).omit({
  id: true,
  createdAt: true,
});

export const insertAiNotificationSchema = createInsertSchema(aiNotifications).omit({
  id: true,
  createdAt: true,
});

export const insertInstallationAgentSchema = createInsertSchema(installationAgents).omit({
  createdAt: true,
  updatedAt: true,
  lastActivity: true,
});

export const insertInstallationJobSchema = createInsertSchema(installationJobs).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertTeamSchema = createInsertSchema(teams).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTeamMemberSchema = createInsertSchema(teamMembers).omit({
  id: true,
  joinedAt: true,
});

export const insertInvestigationSchema = createInsertSchema(investigations).omit({
  id: true,
  caseNumber: true,
  createdAt: true,
  updatedAt: true,
  closedAt: true,
});

export const insertEvidenceSchema = createInsertSchema(evidence).omit({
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
export type AiAgent = typeof aiAgents.$inferSelect;
export type InsertAiAgent = z.infer<typeof insertAiAgentSchema>;
export type AiTask = typeof aiTasks.$inferSelect;
export type InsertAiTask = z.infer<typeof insertAiTaskSchema>;
export type AiNotification = typeof aiNotifications.$inferSelect;
export type InsertAiNotification = z.infer<typeof insertAiNotificationSchema>;
export type Team = typeof teams.$inferSelect;
export type InsertTeam = z.infer<typeof insertTeamSchema>;
export type TeamMember = typeof teamMembers.$inferSelect;
export type InsertTeamMember = z.infer<typeof insertTeamMemberSchema>;
export type Investigation = typeof investigations.$inferSelect;
export type InsertInvestigation = z.infer<typeof insertInvestigationSchema>;
export type Evidence = typeof evidence.$inferSelect;
export type InsertEvidence = z.infer<typeof insertEvidenceSchema>;
export type InstallationAgent = typeof installationAgents.$inferSelect;
export type InsertInstallationAgent = z.infer<typeof insertInstallationAgentSchema>;
export type InstallationJob = typeof installationJobs.$inferSelect;
export type InsertInstallationJob = z.infer<typeof insertInstallationJobSchema>;
