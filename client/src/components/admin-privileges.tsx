import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Shield, 
  Lock, 
  Unlock,
  Key,
  Settings,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Laptop,
  Smartphone,
  Monitor,
  UserCheck,
  Eye,
  EyeOff,
  Fingerprint,
  ShieldCheck
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SystemPrivilege {
  id: string;
  name: string;
  description: string;
  category: "authentication" | "system" | "network" | "security";
  isGranted: boolean;
  isRequired: boolean;
  riskLevel: "low" | "medium" | "high" | "critical";
  platforms: ("windows" | "macos" | "linux" | "android" | "ios")[];
}

interface DeviceAccess {
  deviceId: string;
  deviceName: string;
  platform: string;
  hasAdminAccess: boolean;
  screenLockStatus: "locked" | "unlocked" | "unknown";
  biometricEnabled: boolean;
  lastAccessed: Date;
  permissions: {
    screenControl: boolean;
    systemSettings: boolean;
    networkConfig: boolean;
    processControl: boolean;
    fileSystemAccess: boolean;
  };
}

export default function AdminPrivileges() {
  const { toast } = useToast();
  const [systemPrivileges, setSystemPrivileges] = useState<SystemPrivilege[]>([
    {
      id: "screen-lock-control",
      name: "Screen Lock Control",
      description: "Ability to lock/unlock device screens remotely",
      category: "authentication",
      isGranted: false,
      isRequired: true,
      riskLevel: "high",
      platforms: ["windows", "macos", "linux", "android"]
    },
    {
      id: "biometric-bypass",
      name: "Biometric Authentication Bypass",
      description: "Override biometric authentication for emergency access",
      category: "authentication",
      isGranted: false,
      isRequired: true,
      riskLevel: "critical",
      platforms: ["windows", "macos", "android", "ios"]
    },
    {
      id: "system-settings",
      name: "System Settings Modification",
      description: "Change system-level configuration and security settings",
      category: "system",
      isGranted: false,
      isRequired: true,
      riskLevel: "high",
      platforms: ["windows", "macos", "linux", "android"]
    },
    {
      id: "process-control",
      name: "Process and Service Control",
      description: "Start, stop, and manage system processes and services",
      category: "system",
      isGranted: false,
      isRequired: false,
      riskLevel: "medium",
      platforms: ["windows", "macos", "linux", "android"]
    },
    {
      id: "network-admin",
      name: "Network Administration",
      description: "Configure network settings, VPN, and firewall rules",
      category: "network",
      isGranted: false,
      isRequired: false,
      riskLevel: "medium",
      platforms: ["windows", "macos", "linux", "android"]
    },
    {
      id: "security-policy",
      name: "Security Policy Management",
      description: "Modify security policies, UAC, and access controls",
      category: "security",
      isGranted: false,
      isRequired: true,
      riskLevel: "critical",
      platforms: ["windows", "macos", "linux", "android"]
    },
    {
      id: "android-device-admin",
      name: "Android Device Administrator",
      description: "Access Android device admin features for remote management",
      category: "system",
      isGranted: false,
      isRequired: true,
      riskLevel: "high",
      platforms: ["android"]
    },
    {
      id: "android-accessibility",
      name: "Android Accessibility Service",
      description: "Control Android UI elements and automate interactions",
      category: "system",
      isGranted: false,
      isRequired: true,
      riskLevel: "high",
      platforms: ["android"]
    }
  ]);

  const [connectedDevices, setConnectedDevices] = useState<DeviceAccess[]>([
    {
      deviceId: "laptop-main",
      deviceName: "MacBook Pro",
      platform: "macOS",
      hasAdminAccess: false,
      screenLockStatus: "locked",
      biometricEnabled: true,
      lastAccessed: new Date(),
      permissions: {
        screenControl: false,
        systemSettings: false,
        networkConfig: false,
        processControl: false,
        fileSystemAccess: false
      }
    },
    {
      deviceId: "phone-primary",
      deviceName: "iPhone 15",
      platform: "iOS",
      hasAdminAccess: false,
      screenLockStatus: "locked",
      biometricEnabled: true,
      lastAccessed: new Date(),
      permissions: {
        screenControl: false,
        systemSettings: false,
        networkConfig: false,
        processControl: false,
        fileSystemAccess: false
      }
    },
    {
      deviceId: "android-phone",
      deviceName: "Samsung Galaxy S24",
      platform: "Android",
      hasAdminAccess: false,
      screenLockStatus: "locked",
      biometricEnabled: true,
      lastAccessed: new Date(),
      permissions: {
        screenControl: false,
        systemSettings: false,
        networkConfig: false,
        processControl: false,
        fileSystemAccess: false
      }
    },
    {
      deviceId: "windows-pc",
      deviceName: "Windows Desktop",
      platform: "Windows",
      hasAdminAccess: false,
      screenLockStatus: "unlocked",
      biometricEnabled: false,
      lastAccessed: new Date(),
      permissions: {
        screenControl: false,
        systemSettings: false,
        networkConfig: false,
        processControl: false,
        fileSystemAccess: false
      }
    },
    {
      deviceId: "linux-server",
      deviceName: "Ubuntu Server",
      platform: "Linux",
      hasAdminAccess: false,
      screenLockStatus: "unlocked",
      biometricEnabled: false,
      lastAccessed: new Date(),
      permissions: {
        screenControl: false,
        systemSettings: false,
        networkConfig: false,
        processControl: false,
        fileSystemAccess: false
      }
    }
  ]);

  const [privilegeEscalation, setPrivilegeEscalation] = useState({
    isActive: false,
    method: "credential_prompt",
    authenticationRequired: true,
    timeoutMinutes: 15
  });

  const requestAdminPrivileges = async () => {
    toast({
      title: "Requesting Administrator Privileges",
      description: "Please provide system credentials for elevated access",
      variant: "destructive"
    });

    // This would integrate with system APIs for privilege escalation
    // Requires platform-specific implementation
  };

  const unlockDevice = async (deviceId: string) => {
    const device = connectedDevices.find(d => d.deviceId === deviceId);
    if (!device) return;

    if (!device.hasAdminAccess) {
      toast({
        title: "Insufficient Privileges",
        description: "Administrator access required to unlock devices",
        variant: "destructive"
      });
      return;
    }

    // Simulate device unlock
    setConnectedDevices(prev => prev.map(d => 
      d.deviceId === deviceId 
        ? { ...d, screenLockStatus: "unlocked" as const, lastAccessed: new Date() }
        : d
    ));

    toast({
      title: "Device Unlocked",
      description: `${device.deviceName} screen lock removed remotely`,
    });
  };

  const lockDevice = async (deviceId: string) => {
    const device = connectedDevices.find(d => d.deviceId === deviceId);
    if (!device) return;

    setConnectedDevices(prev => prev.map(d => 
      d.deviceId === deviceId 
        ? { ...d, screenLockStatus: "locked" as const, lastAccessed: new Date() }
        : d
    ));

    toast({
      title: "Device Locked",
      description: `${device.deviceName} screen locked remotely`,
    });
  };

  const togglePrivilege = (privilegeId: string) => {
    const privilege = systemPrivileges.find(p => p.id === privilegeId);
    if (!privilege) return;

    if (!privilege.isGranted) {
      toast({
        title: "Privilege Request",
        description: `Requesting ${privilege.name} - Admin authentication required`,
        variant: "destructive"
      });
    } else {
      setSystemPrivileges(prev => prev.map(p =>
        p.id === privilegeId ? { ...p, isGranted: false } : p
      ));
    }
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case "low": return "bg-green-100 text-green-800";
      case "medium": return "bg-yellow-100 text-yellow-800";
      case "high": return "bg-orange-100 text-orange-800";
      case "critical": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getDeviceIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "macos":
      case "windows":
      case "linux": return <Laptop className="w-4 h-4" />;
      case "ios":
      case "android": return <Smartphone className="w-4 h-4" />;
      default: return <Monitor className="w-4 h-4" />;
    }
  };

  const grantedPrivileges = systemPrivileges.filter(p => p.isGranted).length;
  const requiredPrivileges = systemPrivileges.filter(p => p.isRequired).length;
  const devicesWithAdmin = connectedDevices.filter(d => d.hasAdminAccess).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Shield className="w-5 h-5 mr-2" />
            Administrator Privileges
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant={grantedPrivileges >= requiredPrivileges ? "default" : "destructive"}>
              {grantedPrivileges}/{systemPrivileges.length} Granted
            </Badge>
            <Badge variant={devicesWithAdmin > 0 ? "default" : "secondary"}>
              {devicesWithAdmin} Admin Devices
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Security Warning */}
        <Alert className="border-orange-200 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            Administrator privileges provide elevated system access. Only grant these permissions if you understand the security implications and trust the application completely.
          </AlertDescription>
        </Alert>

        {/* Quick Admin Actions */}
        <div className="flex space-x-2">
          <Button 
            onClick={requestAdminPrivileges}
            variant={grantedPrivileges > 0 ? "outline" : "default"}
            className="flex-1"
          >
            <Key className="w-4 h-4 mr-2" />
            Request Admin Access
          </Button>
          
          <Button 
            variant="outline" 
            onClick={() => setPrivilegeEscalation(prev => ({ ...prev, isActive: !prev.isActive }))}
          >
            <ShieldCheck className="w-4 h-4 mr-2" />
            {privilegeEscalation.isActive ? "Disable" : "Enable"} Escalation
          </Button>
        </div>

        {/* Connected Devices */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Device Access Control</h4>
          
          {connectedDevices.map(device => (
            <div key={device.deviceId} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getDeviceIcon(device.platform)}
                  <div>
                    <div className="font-medium text-sm">{device.deviceName}</div>
                    <div className="text-xs text-gray-500">
                      {device.platform} • Last accessed: {device.lastAccessed.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Badge variant={device.hasAdminAccess ? "default" : "secondary"} className="text-xs">
                    {device.hasAdminAccess ? "Admin" : "User"}
                  </Badge>
                  
                  <Badge 
                    variant={device.screenLockStatus === "unlocked" ? "default" : "outline"} 
                    className="text-xs"
                  >
                    {device.screenLockStatus === "locked" ? <Lock className="w-3 h-3 mr-1" /> : <Unlock className="w-3 h-3 mr-1" />}
                    {device.screenLockStatus}
                  </Badge>
                </div>
              </div>

              {/* Device Controls */}
              <div className="flex space-x-2">
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => unlockDevice(device.deviceId)}
                  disabled={!device.hasAdminAccess}
                >
                  <Unlock className="w-3 h-3 mr-1" />
                  Unlock
                </Button>
                
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => lockDevice(device.deviceId)}
                >
                  <Lock className="w-3 h-3 mr-1" />
                  Lock
                </Button>

                {device.biometricEnabled && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    disabled={!device.hasAdminAccess}
                  >
                    <Fingerprint className="w-3 h-3 mr-1" />
                    Bypass Biometric
                  </Button>
                )}
              </div>

              {/* Permission Details */}
              {device.hasAdminAccess && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center space-x-1">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                    <span>Screen Control</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                    <span>System Settings</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                    <span>Network Config</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                    <span>Process Control</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* System Privileges */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Required System Privileges</h4>
          
          {systemPrivileges.map(privilege => (
            <div key={privilege.id} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium text-sm">{privilege.name}</span>
                    {privilege.isRequired && (
                      <Badge variant="outline" className="text-xs">Required</Badge>
                    )}
                    <Badge className={`text-xs ${getRiskColor(privilege.riskLevel)}`}>
                      {privilege.riskLevel}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500">{privilege.description}</p>
                  <div className="text-xs text-gray-400">
                    Platforms: {privilege.platforms.join(", ")}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  {privilege.isGranted ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <Switch
                    checked={privilege.isGranted}
                    onCheckedChange={() => togglePrivilege(privilege.id)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Voice Commands */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h5 className="font-medium text-blue-900 mb-2 text-sm">Voice Commands for Admin Control</h5>
          <div className="text-xs text-blue-700 space-y-1">
            <p>• "Hey Sticky, unlock [device name]" - Remote screen unlock</p>
            <p>• "Hey Sticky, lock all devices" - Secure all connected devices</p>
            <p>• "Hey Sticky, bypass biometric on [device]" - Emergency access</p>
            <p>• "Hey Sticky, admin mode activate" - Request elevated privileges</p>
            <p>• "Hey Sticky, security lockdown" - Maximum security mode</p>
          </div>
        </div>

        {/* Installation Requirements */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <h5 className="font-medium text-yellow-900 mb-2 text-sm">Installation Requirements</h5>
          <div className="text-xs text-yellow-700 space-y-1">
            <p>• Run installer as Administrator (Windows) or with sudo (macOS/Linux)</p>
            <p>• Grant accessibility permissions for screen control</p>
            <p>• Allow system events and automation access</p>
            <p>• Install device drivers for hardware-level control</p>
            <p>• Configure security policies for remote authentication bypass</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}