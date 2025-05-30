import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertAiAgentSchema } from "@shared/schema";
import { z } from "zod";
import { 
  Bot, 
  Shield, 
  Wrench, 
  Download, 
  Zap, 
  Plus, 
  Play, 
  Pause, 
  Settings, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Brain,
  Cpu,
  Database
} from "lucide-react";
import type { AiAgent, AiTask, Device } from "@shared/schema";

const agentFormSchema = insertAiAgentSchema.extend({
  capabilities: z.any().optional(),
  settings: z.any().optional(),
});

type AgentFormData = z.infer<typeof agentFormSchema>;

export default function AiAgents() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const form = useForm<AgentFormData>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: {
      name: "",
      agentType: "software_installer",
      status: "active",
      capabilities: [],
      settings: {},
    },
  });

  const { data: agents, isLoading } = useQuery<AiAgent[]>({
    queryKey: ["/api/ai/agents"],
    enabled: isAuthenticated,
  });

  const { data: tasks } = useQuery<AiTask[]>({
    queryKey: ["/api/ai/tasks"],
    enabled: isAuthenticated,
  });

  const { data: devices } = useQuery<Device[]>({
    queryKey: ["/api/devices"],
    enabled: isAuthenticated,
  });

  const addAgentMutation = useMutation({
    mutationFn: async (data: AgentFormData) => {
      const agentCapabilities = getDefaultCapabilities(data.agentType);
      const response = await apiRequest("POST", "/api/ai/agents", {
        ...data,
        capabilities: agentCapabilities,
        settings: getDefaultSettings(data.agentType),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai/agents"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "AI Agent Created",
        description: "Your personal AI assistant is now active",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create AI agent",
        variant: "destructive",
      });
    },
  });

  const toggleAgentMutation = useMutation({
    mutationFn: async ({ agentId, status }: { agentId: number; status: string }) => {
      const response = await apiRequest("PATCH", `/api/ai/agents/${agentId}`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai/agents"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update agent status",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AgentFormData) => {
    addAgentMutation.mutate(data);
  };

  const getAgentIcon = (type: string) => {
    switch (type) {
      case "software_installer":
        return <Download className="w-6 h-6" />;
      case "security_monitor":
        return <Shield className="w-6 h-6" />;
      case "bug_fixer":
        return <Wrench className="w-6 h-6" />;
      case "system_optimizer":
        return <Zap className="w-6 h-6" />;
      default:
        return <Bot className="w-6 h-6" />;
    }
  };

  const getAgentColor = (type: string) => {
    switch (type) {
      case "software_installer":
        return "bg-blue-100 text-blue-800";
      case "security_monitor":
        return "bg-red-100 text-red-800";
      case "bug_fixer":
        return "bg-yellow-100 text-yellow-800";
      case "system_optimizer":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 border-green-200";
      case "paused":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "offline":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getDefaultCapabilities = (agentType: string) => {
    switch (agentType) {
      case "software_installer":
        return ["install_packages", "update_software", "manage_dependencies", "verify_installations"];
      case "security_monitor":
        return ["detect_threats", "block_malware", "monitor_network", "security_alerts"];
      case "bug_fixer":
        return ["diagnose_issues", "auto_repair", "system_cleanup", "log_analysis"];
      case "system_optimizer":
        return ["performance_tuning", "memory_optimization", "disk_cleanup", "startup_management"];
      default:
        return [];
    }
  };

  const getDefaultSettings = (agentType: string) => {
    switch (agentType) {
      case "software_installer":
        return { autoInstall: true, verifySignatures: true, updateFrequency: "daily" };
      case "security_monitor":
        return { realTimeScanning: true, quarantineThreats: true, notifyOnThreats: true };
      case "bug_fixer":
        return { autoFix: false, backupBeforeFix: true, detailedLogs: true };
      case "system_optimizer":
        return { optimizeOnIdle: true, aggressiveMode: false, scheduleOptimization: "weekly" };
      default:
        return {};
    }
  };

  const getAgentStats = (agentId: number) => {
    const agentTasks = tasks?.filter(task => task.agentId === agentId) || [];
    const completedTasks = agentTasks.filter(task => task.status === "completed").length;
    const activeTasks = agentTasks.filter(task => task.status === "in_progress").length;
    const successRate = agentTasks.length > 0 ? Math.round((completedTasks / agentTasks.length) * 100) : 0;
    
    return { totalTasks: agentTasks.length, completedTasks, activeTasks, successRate };
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">AI Agents</h2>
                <p className="text-gray-600 mt-1">Personal AI assistants for your PC fleet</p>
              </div>
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-primary hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Deploy AI Agent
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Deploy New AI Agent</DialogTitle>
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
                              <Input placeholder="e.g., Alex - Software Assistant" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="deviceId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Target Device</FormLabel>
                            <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select device" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {devices?.map((device) => (
                                  <SelectItem key={device.id} value={device.id.toString()}>
                                    {device.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="agentType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Agent Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select agent type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="software_installer">Software Installer</SelectItem>
                                <SelectItem value="security_monitor">Security Monitor</SelectItem>
                                <SelectItem value="bug_fixer">Bug Fixer</SelectItem>
                                <SelectItem value="system_optimizer">System Optimizer</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end space-x-2 pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsAddDialogOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={addAgentMutation.isPending}
                          className="bg-primary hover:bg-blue-700"
                        >
                          {addAgentMutation.isPending ? "Deploying..." : "Deploy Agent"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* AI Agent Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Active Agents</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {agents?.filter(a => a.status === "active").length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Bot className="w-6 h-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Tasks Today</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {tasks?.filter(t => t.createdAt && new Date(t.createdAt).toDateString() === new Date().toDateString()).length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Security Alerts</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {tasks?.filter(t => t.taskType === "block_intrusion").length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Success Rate</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {tasks?.length ? Math.round((tasks.filter(t => t.status === "completed").length / tasks.length) * 100) : 0}%
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Brain className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {agents?.map((agent) => {
                const stats = getAgentStats(agent.id);
                const device = devices?.find(d => d.id === agent.deviceId);
                
                return (
                  <Card key={agent.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-12 h-12 ${getAgentColor(agent.agentType)} rounded-lg flex items-center justify-center`}>
                            {getAgentIcon(agent.agentType)}
                          </div>
                          <div>
                            <CardTitle className="text-lg">{agent.name}</CardTitle>
                            <p className="text-sm text-gray-500">{device?.name}</p>
                          </div>
                        </div>
                        <Badge className={getStatusColor(agent.status)}>
                          {agent.status.charAt(0).toUpperCase() + agent.status.slice(1)}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="text-sm">
                        <p className="font-medium text-gray-900 mb-2">
                          {agent.agentType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                        <p className="text-gray-600 text-xs">
                          Specialized AI for {agent.agentType === "software_installer" ? "automated software management" :
                          agent.agentType === "security_monitor" ? "real-time threat detection" :
                          agent.agentType === "bug_fixer" ? "system diagnostics and repair" :
                          "performance optimization"}
                        </p>
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Tasks Completed:</span>
                          <span className="font-medium">{stats.completedTasks}/{stats.totalTasks}</span>
                        </div>
                        
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Success Rate:</span>
                            <span className="font-medium">{stats.successRate}%</span>
                          </div>
                          <Progress value={stats.successRate} className="h-2" />
                        </div>

                        {stats.activeTasks > 0 && (
                          <div className="flex items-center space-x-2 text-sm">
                            <Clock className="w-4 h-4 text-blue-600" />
                            <span className="text-blue-600">{stats.activeTasks} active task{stats.activeTasks !== 1 ? 's' : ''}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex space-x-2 pt-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => toggleAgentMutation.mutate({ 
                            agentId: agent.id, 
                            status: agent.status === "active" ? "paused" : "active" 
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
                              Resume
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
                );
              })}
            </div>
          )}

          {agents && agents.length === 0 && (
            <Card className="text-center py-12">
              <CardContent>
                <Bot className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No AI Agents Deployed</h3>
                <p className="text-gray-500 mb-4">
                  Deploy your first AI assistant to start automating PC management tasks.
                </p>
                <Button 
                  onClick={() => setIsAddDialogOpen(true)}
                  className="bg-primary hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Deploy Your First AI Agent
                </Button>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}