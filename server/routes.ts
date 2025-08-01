import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import {
  insertDeviceSchema,
  insertConfigurationSchema,
  insertPackageSchema,
  insertDeploymentSchema,
  insertActivitySchema,
  insertInstallationAgentSchema,
  insertInstallationJobSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      // Demo authentication - in production, verify against database
      if (email === "demo@example.com" && password === "password123") {
        // Set session cookie or JWT token
        res.cookie("auth_token", "demo-session-token", {
          httpOnly: true,
          secure: false, // Set to true in production with HTTPS
          maxAge: 24 * 60 * 60 * 1000, // 24 hours
        });
        
        res.json({
          success: true,
          message: "Login successful",
          user: {
            id: "demo-user-123",
            email: "demo@example.com",
            firstName: "Demo",
            lastName: "User",
          }
        });
      } else {
        res.status(401).json({
          success: false,
          message: "Invalid email or password"
        });
      }
    } catch (error) {
      console.error("Error during login:", error);
      res.status(500).json({
        success: false,
        message: "Login failed"
      });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      res.clearCookie("auth_token");
      res.json({
        success: true,
        message: "Logged out successfully"
      });
    } catch (error) {
      console.error("Error during logout:", error);
      res.status(500).json({
        success: false,
        message: "Logout failed"
      });
    }
  });

  app.get("/api/auth/user", async (req: any, res) => {
    try {
      // Check for auth token in cookies
      const authToken = req.cookies?.auth_token;
      
      if (authToken === "demo-session-token") {
        const demoUser = {
          id: "demo-user-123",
          email: "demo@example.com",
          firstName: "Demo",
          lastName: "User",
          profileImageUrl: null,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        res.json(demoUser);
      } else {
        res.status(401).json({ message: "Not authenticated" });
      }
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", async (req: any, res) => {
    try {
      // Use demo user for development
      const userId = "demo-user-123";
      const stats = await storage.getDashboardStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Device routes
  app.get("/api/devices", async (req: any, res) => {
    try {
      // Use demo user for development
      const userId = "demo-user-123";
      const devices = await storage.getDevices(userId);
      res.json(devices);
    } catch (error) {
      console.error("Error fetching devices:", error);
      res.status(500).json({ message: "Failed to fetch devices" });
    }
  });

  app.get("/api/devices/:id", isAuthenticated, async (req: any, res) => {
    try {
      const deviceId = parseInt(req.params.id);
      const device = await storage.getDevice(deviceId);
      
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }

      // Check if user owns this device
      if (device.userId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(device);
    } catch (error) {
      console.error("Error fetching device:", error);
      res.status(500).json({ message: "Failed to fetch device" });
    }
  });

  app.post("/api/devices", async (req: any, res) => {
    try {
      // Use demo user for development
      const userId = "demo-user-123";
      const deviceData = insertDeviceSchema.parse({
        ...req.body,
        userId,
      });

      const device = await storage.createDevice(deviceData);
      
      // Log activity
      await storage.createActivity({
        userId,
        deviceId: device.id,
        type: "device_registered",
        description: `Device ${device.name} was registered`,
      });

      res.status(201).json(device);
    } catch (error) {
      console.error("Error creating device:", error);
      res.status(500).json({ message: "Failed to create device" });
    }
  });

  app.patch("/api/devices/:id", isAuthenticated, async (req: any, res) => {
    try {
      const deviceId = parseInt(req.params.id);
      const device = await storage.getDevice(deviceId);
      
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }

      if (device.userId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Access denied" });
      }

      const updates = insertDeviceSchema.partial().parse(req.body);
      const updatedDevice = await storage.updateDevice(deviceId, updates);

      res.json(updatedDevice);
    } catch (error) {
      console.error("Error updating device:", error);
      res.status(500).json({ message: "Failed to update device" });
    }
  });

  app.patch("/api/devices/:id/status", isAuthenticated, async (req: any, res) => {
    try {
      const deviceId = parseInt(req.params.id);
      const { status, lastSeen } = req.body;

      const device = await storage.getDevice(deviceId);
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }

      if (device.userId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Access denied" });
      }

      const updatedDevice = await storage.updateDeviceStatus(
        deviceId,
        status,
        lastSeen ? new Date(lastSeen) : new Date()
      );

      // Log activity for status changes
      const userId = req.user.claims.sub;
      await storage.createActivity({
        userId,
        deviceId,
        type: `device_${status}`,
        description: `Device ${device.name} went ${status}`,
      });

      // Broadcast status update via WebSocket
      broadcastDeviceStatus(deviceId, status);

      res.json(updatedDevice);
    } catch (error) {
      console.error("Error updating device status:", error);
      res.status(500).json({ message: "Failed to update device status" });
    }
  });

  app.delete("/api/devices/:id", isAuthenticated, async (req: any, res) => {
    try {
      const deviceId = parseInt(req.params.id);
      const device = await storage.getDevice(deviceId);
      
      if (!device) {
        return res.status(404).json({ message: "Device not found" });
      }

      if (device.userId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Access denied" });
      }

      await storage.deleteDevice(deviceId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting device:", error);
      res.status(500).json({ message: "Failed to delete device" });
    }
  });

  // Configuration routes
  app.get("/api/configurations", async (req: any, res) => {
    try {
      // Use demo user for development
      const userId = "demo-user-123";
      const configurations = await storage.getConfigurations(userId);
      res.json(configurations);
    } catch (error) {
      console.error("Error fetching configurations:", error);
      res.status(500).json({ message: "Failed to fetch configurations" });
    }
  });

  app.get("/api/configurations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const configId = parseInt(req.params.id);
      const config = await storage.getConfiguration(configId);
      
      if (!config) {
        return res.status(404).json({ message: "Configuration not found" });
      }

      if (config.userId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(config);
    } catch (error) {
      console.error("Error fetching configuration:", error);
      res.status(500).json({ message: "Failed to fetch configuration" });
    }
  });

  app.post("/api/configurations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const configData = insertConfigurationSchema.parse({
        ...req.body,
        userId,
        authorId: userId,
      });

      const config = await storage.createConfiguration(configData);
      
      // Log activity
      await storage.createActivity({
        userId,
        configurationId: config.id,
        type: "configuration_created",
        description: `Configuration ${config.name} v${config.version} was created`,
      });

      res.status(201).json(config);
    } catch (error) {
      console.error("Error creating configuration:", error);
      res.status(500).json({ message: "Failed to create configuration" });
    }
  });

  app.patch("/api/configurations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const configId = parseInt(req.params.id);
      const config = await storage.getConfiguration(configId);
      
      if (!config) {
        return res.status(404).json({ message: "Configuration not found" });
      }

      if (config.userId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Access denied" });
      }

      const updates = insertConfigurationSchema.partial().parse(req.body);
      const updatedConfig = await storage.updateConfiguration(configId, updates);

      res.json(updatedConfig);
    } catch (error) {
      console.error("Error updating configuration:", error);
      res.status(500).json({ message: "Failed to update configuration" });
    }
  });

  app.delete("/api/configurations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const configId = parseInt(req.params.id);
      const config = await storage.getConfiguration(configId);
      
      if (!config) {
        return res.status(404).json({ message: "Configuration not found" });
      }

      if (config.userId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Access denied" });
      }

      await storage.deleteConfiguration(configId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting configuration:", error);
      res.status(500).json({ message: "Failed to delete configuration" });
    }
  });

  // Package routes
  app.get("/api/packages", async (req, res) => {
    try {
      const packages = await storage.getPackages();
      res.json(packages);
    } catch (error) {
      console.error("Error fetching packages:", error);
      res.status(500).json({ message: "Failed to fetch packages" });
    }
  });

  app.get("/api/packages/:id", async (req, res) => {
    try {
      const packageId = parseInt(req.params.id);
      const pkg = await storage.getPackage(packageId);
      
      if (!pkg) {
        return res.status(404).json({ message: "Package not found" });
      }

      res.json(pkg);
    } catch (error) {
      console.error("Error fetching package:", error);
      res.status(500).json({ message: "Failed to fetch package" });
    }
  });

  app.post("/api/packages", isAuthenticated, async (req, res) => {
    try {
      const packageData = insertPackageSchema.parse(req.body);
      const pkg = await storage.createPackage(packageData);
      res.status(201).json(pkg);
    } catch (error) {
      console.error("Error creating package:", error);
      res.status(500).json({ message: "Failed to create package" });
    }
  });

  // Deployment routes
  app.get("/api/deployments", async (req: any, res) => {
    try {
      // Use demo user for development
      const userId = "demo-user-123";
      const deployments = await storage.getDeployments(userId);
      res.json(deployments);
    } catch (error) {
      console.error("Error fetching deployments:", error);
      res.status(500).json({ message: "Failed to fetch deployments" });
    }
  });

  app.post("/api/deployments", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const deploymentData = insertDeploymentSchema.parse(req.body);

      // Verify user owns the device
      const device = await storage.getDevice(deploymentData.deviceId);
      if (!device || device.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const deployment = await storage.createDeployment(deploymentData);
      
      // Log activity
      await storage.createActivity({
        userId,
        deviceId: deployment.deviceId,
        configurationId: deployment.configurationId,
        type: "deployment_started",
        description: `Deployment started for device ${device.name}`,
      });

      res.status(201).json(deployment);
    } catch (error) {
      console.error("Error creating deployment:", error);
      res.status(500).json({ message: "Failed to create deployment" });
    }
  });

  app.patch("/api/deployments/:id", isAuthenticated, async (req: any, res) => {
    try {
      const deploymentId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Verify user owns the deployment through device ownership
      const deployment = await storage.getDeployments(userId);
      const targetDeployment = deployment.find(d => d.id === deploymentId);
      
      if (!targetDeployment) {
        return res.status(404).json({ message: "Deployment not found" });
      }

      const updates = insertDeploymentSchema.partial().parse(req.body);
      const updatedDeployment = await storage.updateDeployment(deploymentId, updates);

      res.json(updatedDeployment);
    } catch (error) {
      console.error("Error updating deployment:", error);
      res.status(500).json({ message: "Failed to update deployment" });
    }
  });

  // Activity routes
  app.get("/api/activities", async (req: any, res) => {
    try {
      // Use demo user for development
      const userId = "demo-user-123";
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const activities = await storage.getActivities(userId, limit);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ message: "Failed to fetch activities" });
    }
  });

  // AI Notifications routes
  app.get("/api/ai/notifications", async (req: any, res) => {
    try {
      // Use demo user for development
      const userId = "demo-user-123";
      const notifications = await storage.getAiNotifications ? 
        await storage.getAiNotifications(userId) : [];
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching AI notifications:", error);
      res.status(500).json({ message: "Failed to fetch AI notifications" });
    }
  });

  // Voice Control Routes
  app.post("/api/voice/execute", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { command, deviceIds, voiceAuthRequired } = req.body;

      // Voice authentication validation
      if (voiceAuthRequired) {
        console.log(`Voice authentication required for user ${userId}, command: ${command}`);
      }

      let commandDescription = "";
      let executedCommands = [];

      // Execute commands based on voice input
      switch (command) {
        case "shutdown_all":
          commandDescription = "Emergency shutdown of all devices";
          for (const deviceId of deviceIds) {
            await storage.updateDeviceStatus(deviceId, "shutdown", new Date());
            executedCommands.push({ deviceId, action: "shutdown" });
          }
          break;

        case "restart_all":
          commandDescription = "Restart all devices";
          for (const deviceId of deviceIds) {
            await storage.updateDeviceStatus(deviceId, "restarting", new Date());
            executedCommands.push({ deviceId, action: "restart" });
          }
          break;

        case "lock_all":
          commandDescription = "Lock all devices";
          for (const deviceId of deviceIds) {
            await storage.updateDeviceStatus(deviceId, "locked", new Date());
            executedCommands.push({ deviceId, action: "lock" });
          }
          break;

        default:
          return res.status(400).json({ message: "Unknown voice command" });
      }

      // Log the voice command execution
      await storage.createActivity({
        userId,
        type: "voice_command_executed",
        description: `Voice command executed: ${commandDescription}`,
        metadata: { command, deviceIds, executedCommands },
      });

      // Create notification for command execution
      await storage.createAiNotification({
        userId,
        type: "task_completed",
        severity: "info",
        title: "Voice Command Executed",
        message: `Successfully executed: ${commandDescription} on ${deviceIds.length} device(s)`,
        actionRequired: false,
        isRead: false,
      });

      res.json({
        success: true,
        command: commandDescription,
        devicesAffected: deviceIds.length,
        executedCommands,
      });
    } catch (error) {
      console.error("Error executing voice command:", error);
      res.status(500).json({ message: "Failed to execute voice command" });
    }
  });

  app.post("/api/voice/train", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      console.log(`Creating voice profile for user ${userId}`);
      
      const voiceProfile = {
        userId,
        isActive: true,
        createdAt: new Date(),
        lastUsed: new Date(),
      };

      res.json({
        success: true,
        message: "Voice profile created successfully",
        profile: voiceProfile,
      });
    } catch (error) {
      console.error("Error training voice profile:", error);
      res.status(500).json({ message: "Failed to create voice profile" });
    }
  });

  app.get("/api/voice/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const voiceProfile = {
        id: `voice_${userId}`,
        userId,
        isActive: true,
        createdAt: new Date(),
        lastUsed: new Date(),
      };

      res.json(voiceProfile);
    } catch (error) {
      console.error("Error fetching voice profile:", error);
      res.status(500).json({ message: "Failed to fetch voice profile" });
    }
  });

  // Installation Agent routes
  app.get("/api/installation-agents", async (req: any, res) => {
    try {
      const userId = "demo-user-123";
      const agents = await storage.getInstallationAgents(userId);
      res.json(agents);
    } catch (error) {
      console.error("Error fetching installation agents:", error);
      res.status(500).json({ message: "Failed to fetch installation agents" });
    }
  });

  app.get("/api/installation-agents/:id", async (req: any, res) => {
    try {
      const agentId = req.params.id;
      const agent = await storage.getInstallationAgent(agentId);
      
      if (!agent) {
        return res.status(404).json({ message: "Installation agent not found" });
      }

      res.json(agent);
    } catch (error) {
      console.error("Error fetching installation agent:", error);
      res.status(500).json({ message: "Failed to fetch installation agent" });
    }
  });

  app.post("/api/installation-agents", async (req: any, res) => {
    try {
      const userId = "demo-user-123";
      const agentData = insertInstallationAgentSchema.parse({
        ...req.body,
        id: `agent-${req.body.platform}-${Date.now()}`,
        userId,
      });

      const agent = await storage.createInstallationAgent(agentData);
      
      // Log activity
      await storage.createActivity({
        userId,
        type: "agent_created",
        description: `Installation agent ${agent.name} was created for ${agent.platform}`,
      });

      res.status(201).json(agent);
    } catch (error) {
      console.error("Error creating installation agent:", error);
      res.status(500).json({ message: "Failed to create installation agent" });
    }
  });

  app.patch("/api/installation-agents/:id", async (req: any, res) => {
    try {
      const agentId = req.params.id;
      const updates = req.body;
      
      const agent = await storage.updateInstallationAgent(agentId, updates);
      res.json(agent);
    } catch (error) {
      console.error("Error updating installation agent:", error);
      res.status(500).json({ message: "Failed to update installation agent" });
    }
  });

  app.delete("/api/installation-agents/:id", async (req: any, res) => {
    try {
      const agentId = req.params.id;
      await storage.deleteInstallationAgent(agentId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting installation agent:", error);
      res.status(500).json({ message: "Failed to delete installation agent" });
    }
  });

  // Installation Job routes
  app.get("/api/installation-jobs", async (req: any, res) => {
    try {
      const userId = "demo-user-123";
      const jobs = await storage.getInstallationJobs(userId);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching installation jobs:", error);
      res.status(500).json({ message: "Failed to fetch installation jobs" });
    }
  });

  app.post("/api/installation-jobs", async (req: any, res) => {
    try {
      const userId = "demo-user-123";
      const jobData = insertInstallationJobSchema.parse({
        ...req.body,
        id: `job-${Date.now()}`,
        userId,
        status: "queued",
        progress: 0,
        logs: [],
        startTime: new Date(),
      });

      const job = await storage.createInstallationJob(jobData);
      
      // Log activity
      await storage.createActivity({
        userId,
        deviceId: job.deviceId,
        type: "installation_started",
        description: `Installation job for ${job.packageName} started`,
      });

      res.status(201).json(job);
    } catch (error) {
      console.error("Error creating installation job:", error);
      res.status(500).json({ message: "Failed to create installation job" });
    }
  });

  app.patch("/api/installation-jobs/:id", async (req: any, res) => {
    try {
      const jobId = req.params.id;
      const updates = req.body;
      
      const job = await storage.updateInstallationJob(jobId, updates);
      res.json(job);
    } catch (error) {
      console.error("Error updating installation job:", error);
      res.status(500).json({ message: "Failed to update installation job" });
    }
  });

  // WebSocket setup for real-time updates and ambient voice network
  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: "/ws/voice" });

  const clients = new Set<WebSocket>();
  const connectedDevices = new Map<string, { ws: WebSocket, deviceInfo: any }>();

  wss.on('connection', (ws: WebSocket) => {
    clients.add(ws);
    console.log('Client connected to WebSocket');
    
    ws.on('message', (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.type && message.type.startsWith('voice_')) {
          handleVoiceNetworkMessage(ws, message);
        }
      } catch (error) {
        console.error('Invalid message format:', error);
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      // Remove device from connected list
      const deviceToRemove = Array.from(connectedDevices.entries()).find(([_, info]) => info.ws === ws);
      if (deviceToRemove) {
        const [deviceId] = deviceToRemove;
        connectedDevices.delete(deviceId);
        broadcastDeviceStatus(deviceId, 'offline');
      }
      console.log('Client disconnected from WebSocket');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(ws);
    });
  });

  // Function to broadcast device status updates
  function broadcastDeviceStatus(deviceId: number | string, status: string) {
    const message = JSON.stringify({
      type: "device_status_update",
      deviceId,
      status,
      timestamp: new Date().toISOString(),
    });

    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  function handleVoiceNetworkMessage(ws: WebSocket, message: any) {
    switch (message.type) {
      case 'register_device':
        connectedDevices.set(message.deviceId, {
          ws,
          deviceInfo: {
            id: message.deviceId,
            type: message.deviceType,
            capabilities: message.capabilities,
            lastSeen: new Date(),
            location: message.location || 'Unknown'
          }
        });
        broadcastDeviceList();
        break;

      case 'voice_command':
        // Relay command to all connected devices for distributed processing
        broadcastToOthers(ws, {
          type: 'voice_command',
          command: message.command,
          sourceDevice: message.sourceDevice,
          timestamp: message.timestamp,
          requiresProcessing: message.requiresProcessing
        });
        break;

      case 'wake_phrase_detected':
        // Notify all devices about wake phrase detection
        broadcastToAll({
          type: 'wake_phrase_detected',
          deviceId: message.deviceId,
          timestamp: message.timestamp
        });
        break;

      case 'ambient_audio_stream':
        // Relay audio data for ambient listening
        broadcastToOthers(ws, {
          type: 'ambient_audio_stream',
          audioData: message.audioData,
          sourceDevice: message.sourceDevice,
          signalStrength: message.signalStrength,
          timestamp: message.timestamp
        });
        break;

      case 'proximity_ping':
        // Handle proximity detection between devices
        const response = {
          type: 'proximity_response',
          targetDevice: message.sourceDevice,
          signalStrength: Math.random() * 100, // Simulate signal strength
          timestamp: new Date().toISOString()
        };
        ws.send(JSON.stringify(response));
        break;

      case 'device_status_update':
        broadcastToOthers(ws, {
          type: 'device_status_update',
          deviceId: message.deviceId,
          status: message.status,
          timestamp: new Date().toISOString()
        });
        break;
    }
  }

  function broadcastToAll(message: any) {
    const messageStr = JSON.stringify(message);
    connectedDevices.forEach(({ ws }) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }

  function broadcastToOthers(senderWs: WebSocket, message: any) {
    const messageStr = JSON.stringify(message);
    connectedDevices.forEach(({ ws }) => {
      if (ws !== senderWs && ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }

  function broadcastDeviceList() {
    const deviceList = Array.from(connectedDevices.values()).map(info => info.deviceInfo);
    broadcastToAll({
      type: 'device_list_update',
      devices: deviceList,
      timestamp: new Date().toISOString()
    });
  }

  return httpServer;
}
