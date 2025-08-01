import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { 
  LayoutDashboard, 
  Computer, 
  GitBranch, 
  Package, 
  FolderSync, 
  Satellite, 
  Settings,
  User,
  MoreVertical,
  Mic,
  Users,
  Bot,
  Bell
} from "lucide-react";

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const navigationItems = [
    {
      path: "/",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      path: "/devices",
      label: "Devices",
      icon: Computer,
      badge: "24",
    },
    {
      path: "/configurations",
      label: "Configurations",
      icon: GitBranch,
    },
    {
      path: "/packages",
      label: "Packages",
      icon: Package,
    },
    {
      path: "/sync",
      label: "FolderSync Status",
      icon: FolderSync,
    },
    {
      path: "/remote",
      label: "Remote Access",
      icon: Satellite,
      badge: "BETA",
      badgeVariant: "warning",
    },
    {
      path: "/ai-agents",
      label: "AI Agents",
      icon: Bot,
    },
    {
      path: "/ai-notifications",
      label: "AI Notifications",
      icon: Bell,
    },
    {
      path: "/voice-control",
      label: "Voice Control",
      icon: Mic,
      badge: "SECURE",
      badgeVariant: "success",
    },
    {
      path: "/teams",
      label: "Teams",
      icon: Users,
    },
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location === "/";
    }
    return location.startsWith(path);
  };

  return (
    <div className="w-64 bg-white shadow-lg border-r border-gray-200 flex flex-col">
      {/* Logo/Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <Settings className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">DeviceSync Pro</h1>
            <p className="text-sm text-gray-500">Enterprise Edition</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          
          return (
            <Link key={item.path} href={item.path}>
              <Button
                variant="ghost"
                className={`w-full justify-start space-x-3 h-auto p-3 ${
                  active
                    ? "bg-blue-50 text-primary hover:bg-blue-50"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    item.badgeVariant === "warning"
                      ? "bg-orange-100 text-orange-700"
                      : "bg-gray-200 text-gray-700"
                  }`}>
                    {item.badge}
                  </span>
                )}
              </Button>
            </Link>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-3 p-3">
          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
            {user?.profileImageUrl ? (
              <img 
                src={user.profileImageUrl} 
                alt="Profile" 
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <User className="w-4 h-4 text-gray-600" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user?.firstName && user?.lastName 
                ? `${user.firstName} ${user.lastName}`
                : user?.email || "Admin User"}
            </p>
            <p className="text-xs text-gray-500 truncate">System Administrator</p>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="p-1"
            onClick={async () => {
              try {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/";
              } catch (error) {
                console.error("Logout failed:", error);
              }
            }}
          >
            <MoreVertical className="w-4 h-4 text-gray-400" />
          </Button>
        </div>
      </div>
    </div>
  );
}
