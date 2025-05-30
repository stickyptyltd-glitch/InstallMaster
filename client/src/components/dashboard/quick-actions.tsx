import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Rocket, Code, Monitor, Shield, Download } from "lucide-react";
import type { Configuration, Device, Package } from "@shared/schema";

export default function QuickActions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedConfig, setSelectedConfig] = useState<string>("");
  const [selectedDevices, setSelectedDevices] = useState<string>("all");

  const { data: configurations } = useQuery<Configuration[]>({
    queryKey: ["/api/configurations"],
  });

  const { data: devices } = useQuery<Device[]>({
    queryKey: ["/api/devices"],
  });

  const { data: packages } = useQuery<Package[]>({
    queryKey: ["/api/packages"],
  });

  const deployMutation = useMutation({
    mutationFn: async ({ configId, deviceFilter }: { configId: string; deviceFilter: string }) => {
      const targetDevices = deviceFilter === "all" 
        ? devices?.filter(d => d.status === "online") 
        : devices?.filter(d => d.status === "online" && d.osType === deviceFilter.replace("_only", ""));

      if (!targetDevices || targetDevices.length === 0) {
        throw new Error("No target devices available");
      }

      // Create deployments for each target device
      const deploymentPromises = targetDevices.map(device =>
        apiRequest("POST", "/api/deployments", {
          deviceId: device.id,
          configurationId: parseInt(configId),
          status: "pending",
        })
      );

      return Promise.all(deploymentPromises);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/deployments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      toast({
        title: "Deployment Started",
        description: `Configuration deployment initiated successfully`,
      });
      setSelectedConfig("");
      setSelectedDevices("all");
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
        title: "Deployment Failed",
        description: error.message || "Failed to start deployment",
        variant: "destructive",
      });
    },
  });

  const handleDeploy = () => {
    if (!selectedConfig) {
      toast({
        title: "Error",
        description: "Please select a configuration",
        variant: "destructive",
      });
      return;
    }

    deployMutation.mutate({
      configId: selectedConfig,
      deviceFilter: selectedDevices,
    });
  };

  const onlineDevices = devices?.filter(d => d.status === "online") || [];
  const windowsDevices = onlineDevices.filter(d => d.osType === "windows");

  const templateConfigs = [
    {
      icon: Code,
      name: "Development Environment",
      description: "Complete development setup with IDEs, tools, and security configurations",
      packages: "15 packages",
      version: "v2.1.0",
      color: "bg-blue-100 text-blue-800",
    },
    {
      icon: Monitor,
      name: "Office Productivity",
      description: "Standard office suite with Microsoft Office, Teams, and essential productivity tools",
      packages: "8 packages",
      version: "v1.3.2",
      color: "bg-green-100 text-green-800",
    },
    {
      icon: Shield,
      name: "Security Baseline",
      description: "Essential security tools including antivirus, VPN client, and compliance software",
      packages: "6 packages",
      version: "v1.5.0",
      color: "bg-red-100 text-red-800",
    },
  ];

  const popularPackages = packages?.slice(0, 3) || [];

  return (
    <div className="space-y-6">
      {/* Quick Deploy */}
      <Card className="border border-gray-100">
        <CardHeader className="border-b border-gray-100">
          <CardTitle>Quick Deploy</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Configuration Template
            </label>
            <Select value={selectedConfig} onValueChange={setSelectedConfig}>
              <SelectTrigger>
                <SelectValue placeholder="Select a configuration" />
              </SelectTrigger>
              <SelectContent>
                {configurations?.map((config) => (
                  <SelectItem key={config.id} value={config.id.toString()}>
                    {config.name} v{config.version}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Target Devices
            </label>
            <Select value={selectedDevices} onValueChange={setSelectedDevices}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  All Online Devices ({onlineDevices.length})
                </SelectItem>
                <SelectItem value="windows_only">
                  Windows Machines Only ({windowsDevices.length})
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={handleDeploy}
            disabled={deployMutation.isPending || !selectedConfig}
            className="w-full bg-primary hover:bg-blue-700"
          >
            <Rocket className="w-4 h-4 mr-2" />
            {deployMutation.isPending ? "Deploying..." : "Deploy Configuration"}
          </Button>
        </CardContent>
      </Card>

      {/* Configuration Templates */}
      <Card className="border border-gray-100">
        <CardHeader className="border-b border-gray-100">
          <CardTitle>Configuration Templates</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-3">
            {templateConfigs.map((template, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-lg p-4 hover:border-primary transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-3 mb-3">
                  <template.icon className="w-5 h-5 text-primary" />
                  <h4 className="font-medium text-gray-900">{template.name}</h4>
                </div>
                <p className="text-sm text-gray-600 mb-3">{template.description}</p>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{template.packages}</Badge>
                  <span className="text-xs text-gray-500">{template.version}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Popular Packages */}
      <Card className="border border-gray-100">
        <CardHeader className="border-b border-gray-100">
          <CardTitle>Popular Packages</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-3">
            {popularPackages.length > 0 ? (
              popularPackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <Download className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-gray-900">{pkg.displayName}</span>
                  </div>
                  <span className="text-xs text-gray-500">v{pkg.version}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">No packages available</p>
            )}
          </div>
          <Button variant="outline" className="w-full mt-4">
            Browse All Packages
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
