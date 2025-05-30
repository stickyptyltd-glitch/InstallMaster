import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Bell, CheckCircle, Clock } from "lucide-react";
import { Link } from "wouter";

interface DashboardStats {
  totalDevices: number;
  onlineDevices: number;
  configurations: number;
  packages: number;
  pendingDeployments: number;
}

export default function Header() {
  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  // Determine sync status based on pending deployments
  const syncStatus = stats?.pendingDeployments === 0 ? "synced" : "syncing";

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Dashboard Overview</h2>
          <p className="text-gray-600 mt-1">Manage your PC configurations and deployments</p>
        </div>
        <div className="flex items-center space-x-4">
          {/* Sync Status Indicator */}
          <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg border ${
            syncStatus === "synced"
              ? "bg-green-50 text-green-700 border-green-200"
              : "bg-yellow-50 text-yellow-700 border-yellow-200"
          }`}>
            {syncStatus === "synced" ? (
              <CheckCircle className="w-4 h-4" />
            ) : (
              <Clock className="w-4 h-4 animate-pulse" />
            )}
            <span className="text-sm font-medium">
              {syncStatus === "synced" ? "All Synced" : "Syncing..."}
            </span>
          </div>

          {/* Notifications */}
          <Button variant="ghost" size="sm" className="relative p-2">
            <Bell className="w-5 h-5 text-gray-400" />
            {stats?.pendingDeployments && stats.pendingDeployments > 0 && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
            )}
          </Button>

          {/* Add Device Button */}
          <Link href="/devices">
            <Button className="bg-primary hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Device
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
