import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import NFCDevicePairing from "@/components/nfc-device-pairing";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDeviceSchema } from "@shared/schema";
import { z } from "zod";
import { Plus, Computer, Laptop, Server, Smartphone, Tablet, Wifi, WifiOff, Clock, MoreVertical } from "lucide-react";
import type { Device } from "@shared/schema";

const deviceFormSchema = insertDeviceSchema.extend({
  deviceInfo: z.any().optional(),
});

type DeviceFormData = z.infer<typeof deviceFormSchema>;

export default function Devices() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const form = useForm<DeviceFormData>({
    resolver: zodResolver(deviceFormSchema),
    defaultValues: {
      name: "",
      hostname: "",
      osType: "windows",
      osVersion: "",
      status: "offline",
      ipAddress: "",
      macAddress: "",
    },
  });

  const { data: devices, isLoading } = useQuery<Device[]>({
    queryKey: ["/api/devices"],
    enabled: isAuthenticated,
  });

  const addDeviceMutation = useMutation({
    mutationFn: async (data: DeviceFormData) => {
      const response = await apiRequest("POST", "/api/devices", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Device added successfully",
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
        description: "Failed to add device",
        variant: "destructive",
      });
    },
  });

  const updateDeviceStatusMutation = useMutation({
    mutationFn: async ({ deviceId, status }: { deviceId: number; status: string }) => {
      const response = await apiRequest("PATCH", `/api/devices/${deviceId}/status`, {
        status,
        lastSeen: new Date().toISOString(),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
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
        description: "Failed to update device status",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DeviceFormData) => {
    addDeviceMutation.mutate(data);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "online":
        return "bg-green-100 text-green-800 border-green-200";
      case "syncing":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "updating":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "online":
        return <Wifi className="w-3 h-3" />;
      case "syncing":
        return <Clock className="w-3 h-3" />;
      case "updating":
        return <Clock className="w-3 h-3" />;
      default:
        return <WifiOff className="w-3 h-3" />;
    }
  };

  const getDeviceIcon = (osType: string) => {
    switch (osType) {
      case "windows":
        return <Computer className="w-5 h-5" />;
      case "macos":
        return <Laptop className="w-5 h-5" />;
      case "linux":
        return <Server className="w-5 h-5" />;
      case "android":
        return <Smartphone className="w-5 h-5" />;
      case "ios":
        return <Tablet className="w-5 h-5" />;
      default:
        return <Computer className="w-5 h-5" />;
    }
  };

  const formatTimeAgo = (date: string | null) => {
    if (!date) return "Never";
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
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
                <h2 className="text-2xl font-semibold text-gray-900">Device Management</h2>
                <p className="text-gray-600 mt-1">Monitor and manage your device fleet</p>
              </div>
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-primary hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Device
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Add New Device</DialogTitle>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Device Name</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., MacBook Pro - Office" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="hostname"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Hostname</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., workstation-001.local" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="osType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Operating System</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select OS type" />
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
                      <FormField
                        control={form.control}
                        name="osVersion"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>OS Version</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Windows 11 Pro" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="ipAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>IP Address</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., 192.168.1.100" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="macAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>MAC Address</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., 00:11:22:33:44:55" {...field} />
                            </FormControl>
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
                          disabled={addDeviceMutation.isPending}
                          className="bg-primary hover:bg-blue-700"
                        >
                          {addDeviceMutation.isPending ? "Adding..." : "Add Device"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Quick Device Pairing */}
              <NFCDevicePairing />

              {/* Existing Devices Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {devices?.map((device) => (
                  <Card key={device.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                          {getDeviceIcon(device.osType)}
                        </div>
                        <div>
                          <CardTitle className="text-lg">{device.name}</CardTitle>
                          <p className="text-sm text-gray-500">{device.hostname}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Badge className={`${getStatusColor(device.status)} flex items-center space-x-1`}>
                        {getStatusIcon(device.status)}
                        <span className="capitalize">{device.status}</span>
                      </Badge>
                      <span className="text-sm text-gray-500">{device.osVersion}</span>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      {device.ipAddress && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">IP Address:</span>
                          <span className="font-mono">{device.ipAddress}</span>
                        </div>
                      )}
                      {device.lastSeen && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Last Seen:</span>
                          <span>{formatTimeAgo(device.lastSeen)}</span>
                        </div>
                      )}
                      {device.lastSync && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Last Sync:</span>
                          <span>{formatTimeAgo(device.lastSync)}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex space-x-2 pt-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => updateDeviceStatusMutation.mutate({ 
                          deviceId: device.id, 
                          status: device.status === "online" ? "offline" : "online" 
                        })}
                        disabled={updateDeviceStatusMutation.isPending}
                      >
                        {device.status === "online" ? "Set Offline" : "Set Online"}
                      </Button>
                      <Button size="sm" variant="outline">
                        Configure
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              </div>
            </div>
          )}

          {devices && devices.length === 0 && (
            <Card className="text-center py-12">
              <CardContent>
                <Computer className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No devices found</h3>
                <p className="text-gray-500 mb-4">
                  Get started by adding your first device to the management platform.
                </p>
                <Button 
                  onClick={() => setIsAddDialogOpen(true)}
                  className="bg-primary hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Device
                </Button>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
