import { useState, useEffect } from "react";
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
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Shield, 
  Camera, 
  AlertTriangle, 
  Eye, 
  Lock,
  Unlock,
  Bell,
  MapPin,
  Clock,
  User,
  Smartphone,
  Monitor,
  Settings,
  Download,
  Play,
  Pause
} from "lucide-react";
import type { Device, AiNotification } from "@shared/schema";

interface SecurityEvent {
  id: number;
  deviceId: number;
  eventType: "unauthorized_access" | "failed_login" | "suspicious_activity" | "physical_tampering";
  severity: "low" | "medium" | "high" | "critical";
  timestamp: Date;
  location: string;
  ipAddress: string;
  userAgent: string;
  photoPath?: string;
  fingerprint?: string;
  attempts: number;
  blocked: boolean;
  metadata: {
    username?: string;
    loginMethod?: string;
    deviceInfo?: string;
    geoLocation?: { lat: number; lng: number; city: string; country: string; };
  };
}

interface SecuritySettings {
  deviceId: number;
  intrusionDetection: boolean;
  motionDetection: boolean;
  photoCapture: boolean;
  videoRecording: boolean;
  realTimeNotifications: boolean;
  lockOnIntrusion: boolean;
  maxFailedAttempts: number;
  motionSensitivity: string;
  cameraQuality: string;
  notificationMethods: string[];
  trustedIPs: string[];
  trustedFingerprints: string[];
}

export default function SecurityMonitoring() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const { data: devices } = useQuery<Device[]>({
    queryKey: ["/api/devices"],
    enabled: isAuthenticated,
  });

  const { data: securityEvents } = useQuery<SecurityEvent[]>({
    queryKey: ["/api/security/events"],
    enabled: isAuthenticated,
    refetchInterval: 5000, // Real-time updates every 5 seconds
    initialData: [
      {
        id: 1,
        deviceId: 1,
        eventType: "motion_detected",
        severity: "medium",
        timestamp: new Date(Date.now() - 300000), // 5 minutes ago
        location: "Home Office",
        ipAddress: "192.168.1.45",
        userAgent: "Motion Sensor v2.1",
        photoPath: "/security/photos/motion_2024_001.jpg",
        videoPath: "/security/videos/motion_2024_001.mp4",
        attempts: 1,
        blocked: false,
        motionData: { intensity: 0.75, duration: 3.2, zone: "front_camera" },
        cameraData: { resolution: "1080p", frameRate: 30, nightVision: false },
        metadata: { 
          deviceInfo: "Motion triggered by unknown person",
          geoLocation: { lat: 40.7128, lng: -74.0060, city: "New York", country: "USA" }
        },
      },
      {
        id: 2,
        deviceId: 1,
        eventType: "unauthorized_access",
        severity: "high",
        timestamp: new Date(Date.now() - 600000), // 10 minutes ago
        location: "Home Office",
        ipAddress: "192.168.1.45",
        userAgent: "Windows 11 Chrome/118.0",
        photoPath: "/security/photos/intrusion_2024_002.jpg",
        attempts: 3,
        blocked: true,
        metadata: { 
          username: "admin",
          loginMethod: "password",
          deviceInfo: "Failed login with photo capture"
        },
      },
      {
        id: 3,
        deviceId: 2,
        eventType: "camera_triggered",
        severity: "low",
        timestamp: new Date(Date.now() - 1800000), // 30 minutes ago
        location: "Living Room",
        ipAddress: "192.168.1.67",
        userAgent: "Security Cam v3.0",
        photoPath: "/security/photos/camera_2024_003.jpg",
        videoPath: "/security/videos/camera_2024_003.mp4",
        attempts: 1,
        blocked: false,
        motionData: { intensity: 0.45, duration: 1.8, zone: "left_sensor" },
        cameraData: { resolution: "720p", frameRate: 24, nightVision: true },
        metadata: { 
          deviceInfo: "Motion near device detected",
          geoLocation: { lat: 40.7128, lng: -74.0060, city: "New York", country: "USA" }
        },
      }
    ]
  });

  const { data: securitySettings } = useQuery<SecuritySettings[]>({
    queryKey: ["/api/security/settings"],
    enabled: isAuthenticated,
  });

  const { data: notifications } = useQuery<AiNotification[]>({
    queryKey: ["/api/ai/notifications"],
    enabled: isAuthenticated,
  });

  const updateSecuritySettingsMutation = useMutation({
    mutationFn: async ({ deviceId, settings }: { deviceId: number; settings: Partial<SecuritySettings> }) => {
      const response = await apiRequest("PATCH", `/api/security/settings/${deviceId}`, settings);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/settings"] });
      toast({
        title: "Security Settings Updated",
        description: "Device protection settings have been applied",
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
        description: "Failed to update security settings",
        variant: "destructive",
      });
    },
  });

  const lockDeviceMutation = useMutation({
    mutationFn: async (deviceId: number) => {
      const response = await apiRequest("POST", `/api/security/lock-device`, { deviceId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      toast({
        title: "Device Locked",
        description: "Device has been locked due to security breach",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to lock device",
        variant: "destructive",
      });
    },
  });

  // Real-time notification system
  useEffect(() => {
    if (securityEvents && securityEvents.length > 0) {
      const recentEvents = securityEvents.filter(event => 
        new Date().getTime() - new Date(event.timestamp).getTime() < 60000 // Last minute
      );

      recentEvents.forEach(event => {
        if (event.severity === "critical" || event.severity === "high") {
          toast({
            title: "🚨 Security Alert",
            description: `Unauthorized access detected on ${getDeviceName(event.deviceId)}`,
            variant: "destructive",
          });

          // Play alert sound (in a real implementation)
          console.log("🚨 Playing security alert sound");
        }
      });
    }
  }, [securityEvents, toast]);

  const getDeviceName = (deviceId: number) => {
    return devices?.find(d => d.id === deviceId)?.name || "Unknown Device";
  };

  const getDeviceSettings = (deviceId: number) => {
    return securitySettings?.find(s => s.deviceId === deviceId) || {
      intrusionDetection: false,
      motionDetection: false,
      photoCapture: false,
      videoRecording: false,
      realTimeNotifications: false,
      lockOnIntrusion: false,
      maxFailedAttempts: 3,
      motionSensitivity: "medium",
      cameraQuality: "720p",
      notificationMethods: ["app"],
      trustedIPs: [],
      trustedFingerprints: [],
    };
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-100 text-red-800 border-red-200";
      case "high":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "low":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case "unauthorized_access":
        return <Lock className="w-5 h-5 text-red-600" />;
      case "failed_login":
        return <User className="w-5 h-5 text-orange-600" />;
      case "suspicious_activity":
        return <Eye className="w-5 h-5 text-yellow-600" />;
      case "physical_tampering":
        return <AlertTriangle className="w-5 h-5 text-purple-600" />;
      default:
        return <Shield className="w-5 h-5" />;
    }
  };

  const formatTimeAgo = (timestamp: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - new Date(timestamp).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const toggleSetting = (deviceId: number, setting: keyof SecuritySettings, value: boolean | string) => {
    updateSecuritySettingsMutation.mutate({
      deviceId,
      settings: { [setting]: value },
    });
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
                <h2 className="text-2xl font-semibold text-gray-900">Security Monitoring</h2>
                <p className="text-gray-600 mt-1">Real-time intrusion detection with photo capture</p>
              </div>
              <div className="flex items-center space-x-3">
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  Live Monitoring Active
                </Badge>
              </div>
            </div>
          </div>

          {/* Security Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Protected Devices</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {securitySettings?.filter(s => s.intrusionDetection).length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Shield className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Threats Blocked</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {securityEvents?.filter(e => e.blocked).length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <Lock className="w-6 h-6 text-red-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Photos Captured</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {securityEvents?.filter(e => e.photoPath).length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Camera className="w-6 h-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Alerts Today</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {securityEvents?.filter(e => 
                        new Date(e.timestamp).toDateString() === new Date().toDateString()
                      ).length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Bell className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Device Security Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Settings className="w-5 h-5" />
                  <span>Device Protection Settings</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {devices?.map((device) => {
                  const settings = getDeviceSettings(device.id);
                  return (
                    <div key={device.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <Monitor className="w-5 h-5 text-gray-600" />
                          <div>
                            <h3 className="font-medium text-gray-900">{device.name}</h3>
                            <p className="text-sm text-gray-500">{device.osType}</p>
                          </div>
                        </div>
                        <Badge className={device.status === "online" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}>
                          {device.status}
                        </Badge>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">Intrusion Detection</p>
                            <p className="text-xs text-gray-500">Monitor unauthorized access attempts</p>
                          </div>
                          <Switch
                            checked={settings.intrusionDetection}
                            onCheckedChange={(checked) => toggleSetting(device.id, "intrusionDetection", checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">Photo Capture</p>
                            <p className="text-xs text-gray-500">Take photos of unauthorized users</p>
                          </div>
                          <Switch
                            checked={settings.photoCapture}
                            onCheckedChange={(checked) => toggleSetting(device.id, "photoCapture", checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">Motion Detection</p>
                            <p className="text-xs text-gray-500">Detect physical movement around device</p>
                          </div>
                          <Switch
                            checked={settings.motionDetection}
                            onCheckedChange={(checked) => toggleSetting(device.id, "motionDetection", checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">Video Recording</p>
                            <p className="text-xs text-gray-500">Record video when motion detected</p>
                          </div>
                          <Switch
                            checked={settings.videoRecording}
                            onCheckedChange={(checked) => toggleSetting(device.id, "videoRecording", checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">Auto-Lock on Intrusion</p>
                            <p className="text-xs text-gray-500">Lock device when threat detected</p>
                          </div>
                          <Switch
                            checked={settings.lockOnIntrusion}
                            onCheckedChange={(checked) => toggleSetting(device.id, "lockOnIntrusion", checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">Real-time Notifications</p>
                            <p className="text-xs text-gray-500">Instant alerts for security events</p>
                          </div>
                          <Switch
                            checked={settings.realTimeNotifications}
                            onCheckedChange={(checked) => toggleSetting(device.id, "realTimeNotifications", checked)}
                          />
                        </div>

                        {settings.motionDetection && (
                          <div className="border-t pt-3 mt-3">
                            <div className="flex items-center justify-between mb-2">
                              <p className="text-sm font-medium text-gray-900">Motion Sensitivity</p>
                              <Badge variant="outline">{settings.motionSensitivity || "medium"}</Badge>
                            </div>
                            <div className="flex space-x-2 text-xs">
                              {["low", "medium", "high"].map((sensitivity) => (
                                <Button
                                  key={sensitivity}
                                  size="sm"
                                  variant={settings.motionSensitivity === sensitivity ? "default" : "outline"}
                                  onClick={() => toggleSetting(device.id, "motionSensitivity" as keyof SecuritySettings, sensitivity)}
                                  className="px-2 py-1 text-xs"
                                >
                                  {sensitivity}
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}

                        {(settings.photoCapture || settings.videoRecording) && (
                          <div className="border-t pt-3 mt-3">
                            <div className="flex items-center justify-between mb-2">
                              <p className="text-sm font-medium text-gray-900">Camera Quality</p>
                              <Badge variant="outline">{settings.cameraQuality || "720p"}</Badge>
                            </div>
                            <div className="flex space-x-2 text-xs">
                              {["480p", "720p", "1080p", "4k"].map((quality) => (
                                <Button
                                  key={quality}
                                  size="sm"
                                  variant={settings.cameraQuality === quality ? "default" : "outline"}
                                  onClick={() => toggleSetting(device.id, "cameraQuality" as keyof SecuritySettings, quality)}
                                  className="px-2 py-1 text-xs"
                                >
                                  {quality}
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Recent Security Events */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <AlertTriangle className="w-5 h-5" />
                  <span>Recent Security Events</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {securityEvents && securityEvents.length > 0 ? (
                  <div className="space-y-4">
                    {securityEvents.slice(0, 10).map((event) => (
                      <div key={event.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-3">
                            {getEventIcon(event.eventType)}
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-1">
                                <h3 className="font-medium text-gray-900">
                                  {event.eventType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </h3>
                                <Badge className={getSeverityColor(event.severity)}>
                                  {event.severity.toUpperCase()}
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-600 mb-2">
                                {getDeviceName(event.deviceId)} - {event.location}
                              </p>
                              <div className="flex items-center space-x-4 text-xs text-gray-500">
                                <div className="flex items-center space-x-1">
                                  <Clock className="w-3 h-3" />
                                  <span>{formatTimeAgo(event.timestamp)}</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  <MapPin className="w-3 h-3" />
                                  <span>{event.ipAddress}</span>
                                </div>
                                {event.attempts > 1 && (
                                  <span className="text-red-600">{event.attempts} attempts</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            {event.photoPath && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setPhotoPreview(event.photoPath!)}
                              >
                                <Camera className="w-3 h-3 mr-1" />
                                View Photo
                              </Button>
                            )}
                            {!event.blocked && (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => lockDeviceMutation.mutate(event.deviceId)}
                              >
                                <Lock className="w-3 h-3 mr-1" />
                                Lock Device
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        {event.metadata.username && (
                          <div className="mt-2 text-sm text-gray-600">
                            Attempted username: <code className="bg-gray-100 px-1 rounded">{event.metadata.username}</code>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No security events detected</p>
                    <p className="text-sm text-gray-400 mt-1">Your devices are secure</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Photo Preview Dialog */}
          {photoPreview && (
            <Dialog open={!!photoPreview} onOpenChange={() => setPhotoPreview(null)}>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>Captured Intruder Photo</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="bg-gray-100 rounded-lg p-4 text-center">
                    <Camera className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Photo captured during unauthorized access attempt</p>
                    <p className="text-sm text-gray-500 mt-2">Path: {photoPreview}</p>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setPhotoPreview(null)}>
                      Close
                    </Button>
                    <Button>
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}

          {/* Motion Detection Demo Card */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Camera className="w-5 h-5 text-primary" />
                <span>Motion Detection & Camera Setup Guide</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">How Motion Detection Works</h3>
                  <div className="space-y-3 text-sm text-gray-600">
                    <div className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                      <p><strong>Motion Sensors:</strong> Detect physical movement within 6 feet of your device</p>
                    </div>
                    <div className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                      <p><strong>Smart Sensitivity:</strong> Filters out pets and environmental movement</p>
                    </div>
                    <div className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                      <p><strong>Time-based:</strong> Only active during hours you specify</p>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">Camera Features</h3>
                  <div className="space-y-3 text-sm text-gray-600">
                    <div className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                      <p><strong>Auto Photo Capture:</strong> Takes pictures immediately when motion detected</p>
                    </div>
                    <div className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                      <p><strong>Video Recording:</strong> Records 30-second clips with audio</p>
                    </div>
                    <div className="flex items-start space-x-2">
                      <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
                      <p><strong>Night Vision:</strong> Infrared capability for dark environments</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-900 mb-3">Security Response Actions</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-red-50 p-3 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                      <span className="font-medium text-red-900">Immediate Response</span>
                    </div>
                    <p className="text-sm text-red-700">
                      Device locks automatically, photo captured, emergency notification sent
                    </p>
                  </div>
                  
                  <div className="bg-yellow-50 p-3 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <Bell className="w-4 h-4 text-yellow-600" />
                      <span className="font-medium text-yellow-900">Alert Notifications</span>
                    </div>
                    <p className="text-sm text-yellow-700">
                      Push notifications, SMS alerts, and email notifications with photo evidence
                    </p>
                  </div>
                  
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      <span className="font-medium text-blue-900">Evidence Collection</span>
                    </div>
                    <p className="text-sm text-blue-700">
                      All photos and videos stored securely with timestamps for investigation
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">Quick Setup Tip</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Enable "Motion Detection" and "Photo Capture" for each device above. 
                      Start with medium sensitivity and adjust based on your environment. 
                      The system learns your patterns and reduces false alarms over time.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Notice */}
          <Alert className="mt-6">
            <Shield className="h-4 w-4" />
            <AlertDescription>
              <strong>Security Protection Active:</strong> Your motion sensors and cameras are monitoring your devices 24/7. 
              When unauthorized access is detected, photos are captured automatically and you receive instant notifications 
              with evidence. All data is encrypted and stored securely for investigation purposes.
            </AlertDescription>
          </Alert>
        </main>
      </div>
    </div>
  );
}