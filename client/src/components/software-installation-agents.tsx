import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Bot, 
  Download, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Pause, 
  Play,
  Settings,
  Package,
  Monitor,
  Smartphone,
  Server,
  Laptop,
  Computer,
  AlertTriangle,
  Zap
} from "lucide-react";

interface InstallationAgent {
  id: string;
  name: string;
  platform: "windows" | "macos" | "linux" | "android" | "ios";
  status: "active" | "paused" | "error" | "idle";
  capabilities: string[];
  currentTask?: {
    packageName: string;
    progress: number;
    status: "installing" | "downloading" | "configuring" | "complete" | "failed";
    deviceId: number;
    deviceName: string;
  };
  statistics: {
    packagesInstalled: number;
    successRate: number;
    averageInstallTime: number;
    lastActivity: Date;
  };
  configuration: {
    autoInstall: boolean;
    retryAttempts: number;
    installTimeout: number;
    allowBetaPackages: boolean;
    packageSources: string[];
  };
}

interface InstallationJob {
  id: string;
  packageName: string;
  platform: string;
  deviceId: number;
  deviceName: string;
  status: "queued" | "in_progress" | "completed" | "failed";
  progress: number;
  startTime: Date;
  estimatedCompletion?: Date;
  logs: string[];
  agentId: string;
}

const agentFormSchema = z.object({
  name: z.string().min(1, "Agent name is required"),
  platform: z.enum(["windows", "macos", "linux", "android", "ios"]),
  autoInstall: z.boolean().default(true),
  retryAttempts: z.number().min(1).max(10).default(3),
  installTimeout: z.number().min(300).max(3600).default(1800),
  allowBetaPackages: z.boolean().default(false),
  packageSources: z.string().default("")
});

type AgentFormData = z.infer<typeof agentFormSchema>;

export default function SoftwareInstallationAgents() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<InstallationAgent | null>(null);

  const form = useForm<AgentFormData>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: {
      name: "",
      platform: "windows",
      autoInstall: true,
      retryAttempts: 3,
      installTimeout: 1800,
      allowBetaPackages: false,
      packageSources: ""
    }
  });

  // Mock data for demonstration
  const [agents] = useState<InstallationAgent[]>([
    {
      id: "agent-win-001",
      name: "Windows Enterprise Agent",
      platform: "windows",
      status: "active",
      capabilities: [
        "MSI Installation", 
        "PowerShell Scripts", 
        "Windows Store Apps", 
        "Registry Modification",
        "Service Management",
        "Group Policy Integration"
      ],
      currentTask: {
        packageName: "Microsoft Office 365",
        progress: 75,
        status: "installing",
        deviceId: 4,
        deviceName: "Windows Gaming PC"
      },
      statistics: {
        packagesInstalled: 147,
        successRate: 98.6,
        averageInstallTime: 12.5,
        lastActivity: new Date()
      },
      configuration: {
        autoInstall: true,
        retryAttempts: 3,
        installTimeout: 1800,
        allowBetaPackages: false,
        packageSources: ["winget", "chocolatey", "msi-direct"]
      }
    },
    {
      id: "agent-mac-001", 
      name: "macOS Deployment Agent",
      platform: "macos",
      status: "active",
      capabilities: [
        "DMG Installation",
        "Homebrew Packages",
        "App Store Apps",
        "PKG Installers",
        "Shell Scripts",
        "Launchd Services"
      ],
      currentTask: {
        packageName: "Docker Desktop",
        progress: 45,
        status: "downloading",
        deviceId: 3,
        deviceName: "MacBook Pro M3"
      },
      statistics: {
        packagesInstalled: 89,
        successRate: 96.2,
        averageInstallTime: 8.7,
        lastActivity: new Date()
      },
      configuration: {
        autoInstall: true,
        retryAttempts: 2,
        installTimeout: 1200,
        allowBetaPackages: true,
        packageSources: ["homebrew", "app-store", "dmg-direct"]
      }
    },
    {
      id: "agent-linux-001",
      name: "Linux Server Agent",
      platform: "linux", 
      status: "idle",
      capabilities: [
        "APT Packages",
        "YUM/DNF Packages",
        "Snap Packages",
        "Flatpak Apps",
        "Source Compilation",
        "Container Deployment"
      ],
      statistics: {
        packagesInstalled: 203,
        successRate: 99.1,
        averageInstallTime: 4.2,
        lastActivity: new Date(Date.now() - 3600000)
      },
      configuration: {
        autoInstall: true,
        retryAttempts: 5,
        installTimeout: 900,
        allowBetaPackages: false,
        packageSources: ["apt", "snap", "flatpak"]
      }
    },
    {
      id: "agent-android-001",
      name: "Android Device Agent",
      platform: "android",
      status: "active",
      capabilities: [
        "APK Installation",
        "Play Store Apps",
        "F-Droid Packages",
        "System Apps",
        "ADB Commands",
        "Package Management"
      ],
      currentTask: {
        packageName: "Signal Private Messenger",
        progress: 100,
        status: "complete",
        deviceId: 2,
        deviceName: "Samsung Galaxy S24"
      },
      statistics: {
        packagesInstalled: 67,
        successRate: 94.8,
        averageInstallTime: 2.1,
        lastActivity: new Date()
      },
      configuration: {
        autoInstall: false,
        retryAttempts: 2,
        installTimeout: 600,
        allowBetaPackages: false,
        packageSources: ["play-store", "apk-direct"]
      }
    },
    {
      id: "agent-ios-001",
      name: "iOS Management Agent",
      platform: "ios",
      status: "paused",
      capabilities: [
        "App Store Apps",
        "Enterprise Apps",
        "TestFlight Beta",
        "Configuration Profiles",
        "MDM Integration",
        "Shortcuts Automation"
      ],
      statistics: {
        packagesInstalled: 34,
        successRate: 91.7,
        averageInstallTime: 3.8,
        lastActivity: new Date(Date.now() - 7200000)
      },
      configuration: {
        autoInstall: false,
        retryAttempts: 1,
        installTimeout: 300,
        allowBetaPackages: true,
        packageSources: ["app-store", "testflight"]
      }
    }
  ]);

  const [installationJobs] = useState<InstallationJob[]>([
    {
      id: "job-001",
      packageName: "Microsoft Office 365",
      platform: "windows",
      deviceId: 4,
      deviceName: "Windows Gaming PC",
      status: "in_progress",
      progress: 75,
      startTime: new Date(Date.now() - 900000),
      estimatedCompletion: new Date(Date.now() + 300000),
      logs: [
        "Download started from official Microsoft servers",
        "Package verification completed successfully",
        "Beginning installation process...",
        "Installing Word, Excel, PowerPoint..."
      ],
      agentId: "agent-win-001"
    },
    {
      id: "job-002", 
      packageName: "Docker Desktop",
      platform: "macos",
      deviceId: 3,
      deviceName: "MacBook Pro M3",
      status: "in_progress",
      progress: 45,
      startTime: new Date(Date.now() - 600000),
      estimatedCompletion: new Date(Date.now() + 600000),
      logs: [
        "Downloading Docker Desktop for Mac (Apple Silicon)",
        "Verifying package integrity...",
        "Preparing installation environment"
      ],
      agentId: "agent-mac-001"
    },
    {
      id: "job-003",
      packageName: "Signal Private Messenger", 
      platform: "android",
      deviceId: 2,
      deviceName: "Samsung Galaxy S24",
      status: "completed",
      progress: 100,
      startTime: new Date(Date.now() - 300000),
      logs: [
        "Package downloaded from Google Play Store",
        "Installation completed successfully",
        "App permissions configured",
        "Setup verification complete"
      ],
      agentId: "agent-android-001"
    }
  ]);

  const createAgentMutation = useMutation({
    mutationFn: async (data: AgentFormData) => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/installation-agents"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Installation agent created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create installation agent",
        variant: "destructive",
      });
    }
  });

  const toggleAgentMutation = useMutation({
    mutationFn: async ({ agentId, action }: { agentId: string; action: "start" | "pause" }) => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      return { agentId, action };
    },
    onSuccess: (data) => {
      toast({
        title: "Success",
        description: `Agent ${data.action === "start" ? "started" : "paused"} successfully`,
      });
    }
  });

  const onSubmit = (data: AgentFormData) => {
    createAgentMutation.mutate(data);
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case "windows": return <Computer className="w-5 h-5" />;
      case "macos": return <Laptop className="w-5 h-5" />;
      case "linux": return <Server className="w-5 h-5" />;
      case "android": return <Smartphone className="w-5 h-5" />;
      case "ios": return <Monitor className="w-5 h-5" />;
      default: return <Package className="w-5 h-5" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800 border-green-200";
      case "paused": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "error": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active": return <CheckCircle className="w-4 h-4" />;
      case "paused": return <Pause className="w-4 h-4" />;
      case "error": return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-semibold text-gray-900">Software Installation Agents</h3>
          <p className="text-gray-600 mt-1">AI-powered autonomous software deployment across all platforms</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-blue-700">
              <Bot className="w-4 h-4 mr-2" />
              Create Agent
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create Installation Agent</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Agent Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Windows Enterprise Agent" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="platform"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Platform</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select platform" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="windows">Windows</SelectItem>
                          <SelectItem value="macos">macOS</SelectItem>
                          <SelectItem value="linux">Linux</SelectItem>
                          <SelectItem value="android">Android</SelectItem>
                          <SelectItem value="ios">iOS</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="retryAttempts"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Retry Attempts</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1" 
                            max="10" 
                            {...field} 
                            onChange={e => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="installTimeout"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Timeout (seconds)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="300" 
                            max="3600" 
                            {...field}
                            onChange={e => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="autoInstall"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel>Auto Installation</FormLabel>
                        <p className="text-sm text-gray-500">
                          Automatically install approved packages
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="allowBetaPackages"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel>Allow Beta Packages</FormLabel>
                        <p className="text-sm text-gray-500">
                          Install pre-release and beta software
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCreateDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createAgentMutation.isPending}
                    className="bg-primary hover:bg-blue-700"
                  >
                    {createAgentMutation.isPending ? "Creating..." : "Create Agent"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Agent Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {agents.map((agent) => (
          <Card key={agent.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    {getPlatformIcon(agent.platform)}
                  </div>
                  <div>
                    <CardTitle className="text-lg">{agent.name}</CardTitle>
                    <p className="text-sm text-gray-500 capitalize">{agent.platform}</p>
                  </div>
                </div>
                <Badge className={`${getStatusColor(agent.status)} flex items-center space-x-1`}>
                  {getStatusIcon(agent.status)}
                  <span className="capitalize">{agent.status}</span>
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Current Task */}
              {agent.currentTask && (
                <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Current Task</span>
                    <Badge variant="outline" className="text-xs">
                      {agent.currentTask.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-700">{agent.currentTask.packageName}</p>
                  <p className="text-xs text-gray-500">on {agent.currentTask.deviceName}</p>
                  <Progress value={agent.currentTask.progress} className="h-2" />
                  <p className="text-xs text-gray-500">{agent.currentTask.progress}% complete</p>
                </div>
              )}

              {/* Statistics */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Packages Installed</p>
                  <p className="font-semibold">{agent.statistics.packagesInstalled}</p>
                </div>
                <div>
                  <p className="text-gray-500">Success Rate</p>
                  <p className="font-semibold">{agent.statistics.successRate}%</p>
                </div>
                <div>
                  <p className="text-gray-500">Avg Install Time</p>
                  <p className="font-semibold">{agent.statistics.averageInstallTime} min</p>
                </div>
                <div>
                  <p className="text-gray-500">Last Activity</p>
                  <p className="font-semibold">
                    {agent.statistics.lastActivity.toLocaleTimeString()}
                  </p>
                </div>
              </div>

              {/* Capabilities */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Capabilities</p>
                <div className="flex flex-wrap gap-1">
                  {agent.capabilities.slice(0, 3).map((capability) => (
                    <Badge key={capability} variant="secondary" className="text-xs">
                      {capability}
                    </Badge>
                  ))}
                  {agent.capabilities.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{agent.capabilities.length - 3} more
                    </Badge>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-2 pt-2">
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => toggleAgentMutation.mutate({ 
                    agentId: agent.id, 
                    action: agent.status === "active" ? "pause" : "start" 
                  })}
                  disabled={toggleAgentMutation.isPending}
                >
                  {agent.status === "active" ? (
                    <>
                      <Pause className="w-3 h-3 mr-1" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 mr-1" />
                      Start
                    </>
                  )}
                </Button>
                <Button size="sm" variant="outline">
                  <Settings className="w-3 h-3 mr-1" />
                  Configure
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Active Installation Jobs */}
      <div className="space-y-4">
        <h4 className="text-lg font-semibold text-gray-900">Active Installation Jobs</h4>
        <div className="space-y-3">
          {installationJobs.map((job) => (
            <Card key={job.id} className="border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Download className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <h5 className="font-medium">{job.packageName}</h5>
                      <p className="text-sm text-gray-500">
                        {job.deviceName} • {job.platform}
                      </p>
                    </div>
                  </div>
                  <Badge 
                    className={
                      job.status === "completed" ? "bg-green-100 text-green-800" :
                      job.status === "failed" ? "bg-red-100 text-red-800" :
                      "bg-blue-100 text-blue-800"
                    }
                  >
                    {job.status.replace("_", " ")}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span>{job.progress}%</span>
                  </div>
                  <Progress value={job.progress} className="h-2" />
                  
                  {job.estimatedCompletion && (
                    <p className="text-xs text-gray-500">
                      Estimated completion: {job.estimatedCompletion.toLocaleTimeString()}
                    </p>
                  )}
                </div>

                {/* Recent Logs */}
                <div className="mt-3 bg-gray-50 rounded p-2">
                  <p className="text-xs font-medium text-gray-700 mb-1">Recent Activity</p>
                  <p className="text-xs text-gray-600">
                    {job.logs[job.logs.length - 1]}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}