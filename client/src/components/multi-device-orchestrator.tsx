import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Monitor, Smartphone, Laptop, Server, Wifi, WifiOff, Play, Pause, RotateCcw, Power, CheckCircle, AlertCircle, Clock } from "lucide-react";
import type { Device } from "@shared/schema";

interface DeviceGroup {
  id: string;
  name: string;
  devices: Device[];
  priority: "high" | "medium" | "low";
  executionOrder: "parallel" | "sequential" | "smart";
}

interface ExecutionPlan {
  groups: DeviceGroup[];
  estimatedDuration: number;
  risksIdentified: string[];
  dependencies: string[];
  rollbackStrategy: string;
}

interface CommandExecution {
  deviceId: number;
  status: "pending" | "executing" | "completed" | "failed" | "rolled_back";
  progress: number;
  startTime?: Date;
  endTime?: Date;
  error?: string;
}

interface MultiDeviceOrchestratorProps {
  command: string;
  devices: Device[];
  onExecutionComplete: (results: CommandExecution[]) => void;
  onCancel: () => void;
}

export default function MultiDeviceOrchestrator({ command, devices, onExecutionComplete, onCancel }: MultiDeviceOrchestratorProps) {
  const [executionPlan, setExecutionPlan] = useState<ExecutionPlan | null>(null);
  const [executions, setExecutions] = useState<CommandExecution[]>([]);
  const [isPlanning, setIsPlanning] = useState(true);
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentPhase, setCurrentPhase] = useState<string>("");
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    generateExecutionPlan();
  }, [command, devices]);

  const generateExecutionPlan = async () => {
    setIsPlanning(true);
    setCurrentPhase("Analyzing device topology");
    
    await new Promise(resolve => setTimeout(resolve, 800));
    setCurrentPhase("Calculating optimal execution order");
    
    await new Promise(resolve => setTimeout(resolve, 600));
    setCurrentPhase("Identifying dependencies and risks");
    
    await new Promise(resolve => setTimeout(resolve, 700));

    // Create intelligent device groups
    const groups = createDeviceGroups(devices, command);
    
    // Calculate execution metrics
    const plan: ExecutionPlan = {
      groups,
      estimatedDuration: calculateDuration(groups, command),
      risksIdentified: identifyRisks(groups, command),
      dependencies: analyzeDependencies(groups),
      rollbackStrategy: generateRollbackStrategy(command)
    };

    setExecutionPlan(plan);
    setIsPlanning(false);
  };

  const createDeviceGroups = (deviceList: Device[], cmd: string): DeviceGroup[] => {
    const groups: DeviceGroup[] = [];
    
    // Group by device type and criticality
    const servers = deviceList.filter(d => d.osType === "linux" && d.name.toLowerCase().includes("server"));
    const workstations = deviceList.filter(d => d.osType === "windows" || d.osType === "macos");
    const mobile = deviceList.filter(d => d.osType === "android" || d.osType === "ios");
    
    if (servers.length > 0) {
      groups.push({
        id: "critical-servers",
        name: "Critical Servers",
        devices: servers,
        priority: "high",
        executionOrder: cmd.includes("shutdown") ? "sequential" : "parallel"
      });
    }

    if (workstations.length > 0) {
      groups.push({
        id: "workstations",
        name: "Workstations",
        devices: workstations,
        priority: "medium",
        executionOrder: "parallel"
      });
    }

    if (mobile.length > 0) {
      groups.push({
        id: "mobile-devices",
        name: "Mobile Devices",
        devices: mobile,
        priority: "low",
        executionOrder: "parallel"
      });
    }

    return groups;
  };

  const calculateDuration = (groups: DeviceGroup[], cmd: string): number => {
    let totalTime = 0;
    
    groups.forEach(group => {
      const baseTime = getCommandBaseTime(cmd);
      const deviceCount = group.devices.length;
      
      if (group.executionOrder === "sequential") {
        totalTime += baseTime * deviceCount;
      } else {
        totalTime += baseTime + (deviceCount * 0.1); // Parallel overhead
      }
    });
    
    return Math.round(totalTime);
  };

  const getCommandBaseTime = (cmd: string): number => {
    if (cmd.includes("shutdown")) return 15;
    if (cmd.includes("restart")) return 30;
    if (cmd.includes("lock")) return 3;
    if (cmd.includes("update")) return 120;
    return 10;
  };

  const identifyRisks = (groups: DeviceGroup[], cmd: string): string[] => {
    const risks: string[] = [];
    
    if (cmd.includes("shutdown") || cmd.includes("restart")) {
      risks.push("Service disruption during execution");
      risks.push("Potential data loss if unsaved work exists");
    }
    
    const totalDevices = groups.reduce((sum, g) => sum + g.devices.length, 0);
    if (totalDevices > 20) {
      risks.push("Large-scale operation may impact network performance");
    }
    
    const hasServers = groups.some(g => g.id === "critical-servers");
    if (hasServers) {
      risks.push("Critical infrastructure will be affected");
    }
    
    return risks;
  };

  const analyzeDependencies = (groups: DeviceGroup[]): string[] => {
    const deps: string[] = [];
    
    if (groups.some(g => g.id === "critical-servers")) {
      deps.push("Servers must complete before dependent workstations");
      deps.push("Database connections should be gracefully closed");
    }
    
    deps.push("Network connectivity required throughout execution");
    deps.push("Administrative privileges needed on all target devices");
    
    return deps;
  };

  const generateRollbackStrategy = (cmd: string): string => {
    if (cmd.includes("shutdown")) {
      return "Wake-on-LAN packets will be sent to restore failed devices";
    }
    if (cmd.includes("lock")) {
      return "Unlock commands will be queued for automatic execution";
    }
    if (cmd.includes("update")) {
      return "System restore points will be created before execution";
    }
    return "Command reversal will be attempted automatically";
  };

  const executeCommand = async () => {
    if (!executionPlan) return;
    
    setIsExecuting(true);
    const allExecutions: CommandExecution[] = [];
    
    // Initialize execution tracking
    executionPlan.groups.forEach(group => {
      group.devices.forEach(device => {
        allExecutions.push({
          deviceId: device.id,
          status: "pending",
          progress: 0
        });
      });
    });
    
    setExecutions([...allExecutions]);

    // Execute groups in priority order
    for (const group of executionPlan.groups) {
      setCurrentPhase(`Executing: ${group.name}`);
      
      if (group.executionOrder === "sequential") {
        for (const device of group.devices) {
          await executeOnDevice(device, allExecutions);
        }
      } else {
        // Parallel execution
        await Promise.all(
          group.devices.map(device => executeOnDevice(device, allExecutions))
        );
      }
    }

    setIsExecuting(false);
    setCurrentPhase("Execution completed");
    onExecutionComplete(allExecutions);
  };

  const executeOnDevice = async (device: Device, executions: CommandExecution[]) => {
    const execution = executions.find(e => e.deviceId === device.id);
    if (!execution) return;

    execution.status = "executing";
    execution.startTime = new Date();
    setExecutions([...executions]);

    // Simulate execution with progress
    for (let progress = 0; progress <= 100; progress += 10) {
      execution.progress = progress;
      setExecutions([...executions]);
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    // Simulate success/failure
    const success = Math.random() > 0.1; // 90% success rate
    execution.status = success ? "completed" : "failed";
    execution.endTime = new Date();
    execution.progress = 100;
    
    if (!success) {
      execution.error = "Connection timeout - device may be offline";
    }

    setExecutions([...executions]);
  };

  const getDeviceIcon = (osType: string, name: string) => {
    if (osType === "linux" && name.toLowerCase().includes("server")) return <Server className="w-4 h-4" />;
    if (osType === "macos" || name.toLowerCase().includes("macbook")) return <Laptop className="w-4 h-4" />;
    if (osType === "android" || osType === "ios") return <Smartphone className="w-4 h-4" />;
    return <Monitor className="w-4 h-4" />;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed": return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed": return <AlertCircle className="w-4 h-4 text-red-500" />;
      case "executing": return <Play className="w-4 h-4 text-blue-500 animate-pulse" />;
      case "pending": return <Clock className="w-4 h-4 text-gray-400" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  if (isPlanning) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Planning Multi-Device Execution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
              {currentPhase}
            </div>
            <Progress value={75} className="w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!executionPlan) return null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Multi-Device Orchestration Plan</CardTitle>
            <Button variant="outline" size="sm" onClick={() => setShowDetails(!showDetails)}>
              {showDetails ? "Hide" : "Show"} Details
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {executionPlan.groups.reduce((sum, g) => sum + g.devices.length, 0)}
              </div>
              <div className="text-sm text-gray-600">Total Devices</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {executionPlan.estimatedDuration}s
              </div>
              <div className="text-sm text-gray-600">Est. Duration</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {executionPlan.groups.length}
              </div>
              <div className="text-sm text-gray-600">Execution Groups</div>
            </div>
          </div>

          {showDetails && (
            <Tabs defaultValue="groups" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="groups">Device Groups</TabsTrigger>
                <TabsTrigger value="risks">Risk Analysis</TabsTrigger>
                <TabsTrigger value="dependencies">Dependencies</TabsTrigger>
              </TabsList>
              
              <TabsContent value="groups" className="space-y-3">
                {executionPlan.groups.map(group => (
                  <Card key={group.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{group.name}</h4>
                        <div className="flex items-center gap-2">
                          <Badge variant={group.priority === "high" ? "destructive" : group.priority === "medium" ? "default" : "secondary"}>
                            {group.priority}
                          </Badge>
                          <Badge variant="outline">
                            {group.executionOrder}
                          </Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {group.devices.map(device => (
                          <div key={device.id} className="flex items-center gap-2 text-sm">
                            {getDeviceIcon(device.osType, device.name)}
                            <span>{device.name}</span>
                            <Badge variant={device.status === "online" ? "default" : "secondary"} className="ml-auto">
                              {device.status === "online" ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>
              
              <TabsContent value="risks" className="space-y-2">
                {executionPlan.risksIdentified.map((risk, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    <AlertCircle className="w-4 h-4 text-orange-500" />
                    {risk}
                  </div>
                ))}
              </TabsContent>
              
              <TabsContent value="dependencies" className="space-y-2">
                {executionPlan.dependencies.map((dep, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-blue-500" />
                    {dep}
                  </div>
                ))}
                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                  <div className="font-medium text-sm text-blue-900 mb-1">Rollback Strategy</div>
                  <div className="text-sm text-blue-700">{executionPlan.rollbackStrategy}</div>
                </div>
              </TabsContent>
            </Tabs>
          )}

          <div className="flex gap-2 mt-4">
            <Button 
              onClick={executeCommand} 
              disabled={isExecuting}
              className="flex-1"
            >
              {isExecuting ? (
                <>
                  <Pause className="w-4 h-4 mr-2" />
                  Executing...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Execute Plan
                </>
              )}
            </Button>
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>

      {isExecuting && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Play className="w-5 h-5 text-blue-500 animate-pulse" />
              Execution Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="text-sm font-medium">{currentPhase}</div>
              {executions.map(execution => {
                const device = devices.find(d => d.id === execution.deviceId);
                if (!device) return null;
                
                return (
                  <div key={execution.deviceId} className="flex items-center gap-3">
                    {getDeviceIcon(device.osType, device.name)}
                    <span className="flex-1 text-sm">{device.name}</span>
                    {getStatusIcon(execution.status)}
                    <div className="w-24">
                      <Progress value={execution.progress} className="h-2" />
                    </div>
                    <span className="text-xs text-gray-500 w-16">{execution.progress}%</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}