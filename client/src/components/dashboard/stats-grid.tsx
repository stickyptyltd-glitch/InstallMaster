import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Computer, Wifi, Settings, Package } from "lucide-react";

interface DashboardStats {
  totalDevices: number;
  onlineDevices: number;
  configurations: number;
  packages: number;
  pendingDeployments: number;
}

export default function StatsGrid() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-20 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const statCards = [
    {
      title: "Total Devices",
      value: stats?.totalDevices || 0,
      icon: Computer,
      bgColor: "bg-blue-100",
      iconColor: "text-primary",
      change: "+8.3%",
      changeText: "from last month",
    },
    {
      title: "Online Now",
      value: stats?.onlineDevices || 0,
      icon: Wifi,
      bgColor: "bg-green-100",
      iconColor: "text-green-600",
      change: `${stats?.totalDevices ? Math.round((stats.onlineDevices / stats.totalDevices) * 100) : 0}%`,
      changeText: "uptime",
    },
    {
      title: "Configurations",
      value: stats?.configurations || 0,
      icon: Settings,
      bgColor: "bg-purple-100",
      iconColor: "text-purple-600",
      change: `${stats?.pendingDeployments || 0} pending`,
      changeText: "deployments",
    },
    {
      title: "Packages",
      value: stats?.packages || 0,
      icon: Package,
      bgColor: "bg-orange-100",
      iconColor: "text-orange-600",
      change: "All updated",
      changeText: "",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {statCards.map((stat, index) => (
        <Card key={index} className="border border-gray-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm font-medium">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
                <stat.icon className={`w-6 h-6 ${stat.iconColor}`} />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-sm font-medium text-green-600">{stat.change}</span>
              {stat.changeText && (
                <span className="text-gray-500 text-sm ml-2">{stat.changeText}</span>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
