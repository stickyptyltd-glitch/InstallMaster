import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FolderSync, CheckCircle, AlertTriangle, Package, GitBranch, WifiOff } from "lucide-react";
import type { Activity } from "@shared/schema";

export default function ActivityFeed() {
  const { data: activities, isLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
  });

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "device_online":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "device_offline":
        return <WifiOff className="w-4 h-4 text-gray-600" />;
      case "device_syncing":
        return <FolderSync className="w-4 h-4 text-blue-600" />;
      case "configuration_created":
      case "configuration_deployed":
        return <GitBranch className="w-4 h-4 text-purple-600" />;
      case "deployment_started":
      case "deployment_completed":
        return <FolderSync className="w-4 h-4 text-blue-600" />;
      case "deployment_failed":
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      case "package_installed":
        return <Package className="w-4 h-4 text-green-600" />;
      default:
        return <CheckCircle className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case "device_online":
      case "deployment_completed":
      case "package_installed":
        return "bg-green-100";
      case "device_offline":
        return "bg-gray-100";
      case "device_syncing":
      case "deployment_started":
        return "bg-blue-100";
      case "configuration_created":
      case "configuration_deployed":
        return "bg-purple-100";
      case "deployment_failed":
        return "bg-red-100";
      default:
        return "bg-gray-100";
    }
  };

  const formatTimeAgo = (date: string) => {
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
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-start space-x-3 animate-pulse">
                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-24"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-gray-100">
      <CardHeader className="border-b border-gray-100">
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {!activities || activities.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No recent activity</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.slice(0, 6).map((activity) => (
              <div key={activity.id} className="flex items-start space-x-3">
                <div className={`w-8 h-8 ${getActivityColor(activity.type)} rounded-full flex items-center justify-center flex-shrink-0`}>
                  {getActivityIcon(activity.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900">{activity.description}</p>
                  <p className="text-xs text-gray-500 mt-1">{formatTimeAgo(activity.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        {activities && activities.length > 6 && (
          <Button variant="ghost" className="w-full mt-4 text-primary hover:text-blue-700">
            View All Activity
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
