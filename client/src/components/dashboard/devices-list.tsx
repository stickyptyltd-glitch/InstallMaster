import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Computer, Laptop, Server, Wifi, WifiOff, Clock } from "lucide-react";
import { Link } from "wouter";
import type { Device } from "@shared/schema";

export default function DevicesList() {
  const { data: devices, isLoading } = useQuery<Device[]>({
    queryKey: ["/api/devices"],
  });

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
        return <Computer className="w-5 h-5 text-gray-600" />;
      case "macos":
        return <Laptop className="w-5 h-5 text-gray-600" />;
      case "linux":
        return <Server className="w-5 h-5 text-gray-600" />;
      default:
        return <Computer className="w-5 h-5 text-gray-600" />;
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

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Devices</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4 p-4 border border-gray-100 rounded-lg animate-pulse">
                <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-48"></div>
                </div>
                <div className="h-6 bg-gray-200 rounded w-16"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const recentDevices = devices?.slice(0, 5) || [];

  return (
    <Card className="border border-gray-100">
      <CardHeader className="border-b border-gray-100">
        <div className="flex items-center justify-between">
          <CardTitle>Recent Devices</CardTitle>
          <Link href="/devices">
            <Button variant="ghost" className="text-primary hover:text-blue-700">
              View All
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        {recentDevices.length === 0 ? (
          <div className="text-center py-8">
            <Computer className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No devices registered yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentDevices.map((device) => (
              <div
                key={device.id}
                className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    {getDeviceIcon(device.osType)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{device.name}</p>
                    <p className="text-sm text-gray-500">{device.hostname || device.osVersion}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge className={`${getStatusColor(device.status)} flex items-center space-x-1`}>
                    {getStatusIcon(device.status)}
                    <span className="capitalize">{device.status}</span>
                  </Badge>
                  <span className="text-sm text-gray-500">{formatTimeAgo(device.lastSeen)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
