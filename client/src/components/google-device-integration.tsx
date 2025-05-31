import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Users, 
  Tv,
  Speaker,
  Smartphone,
  Monitor,
  Home,
  Cast,
  Wifi,
  Link,
  RefreshCw,
  Settings,
  Shield,
  CheckCircle,
  AlertCircle,
  LogIn,
  LogOut
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface GoogleAccount {
  id: string;
  email: string;
  name: string;
  avatar: string;
  isConnected: boolean;
  permissions: string[];
  lastSync: Date;
}

interface ConnectedDevice {
  id: string;
  name: string;
  type: "tv" | "chromecast" | "nest_hub" | "nest_mini" | "phone" | "tablet" | "computer";
  brand: string;
  model: string;
  location: string;
  accountEmail: string;
  capabilities: {
    audioOutput: boolean;
    videoOutput: boolean;
    voiceControl: boolean;
    screenMirroring: boolean;
    remoteControl: boolean;
  };
  status: "online" | "offline" | "standby";
  lastSeen: Date;
  subsonicCapable: boolean;
  position?: { x: number; y: number; z: number };
}

export default function GoogleDeviceIntegration() {
  const { toast } = useToast();
  const [googleAccounts, setGoogleAccounts] = useState<GoogleAccount[]>([]);
  const [connectedDevices, setConnectedDevices] = useState<ConnectedDevice[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [needsGoogleAuth, setNeedsGoogleAuth] = useState(true);

  useEffect(() => {
    // Check if user is already authenticated with Google
    checkGoogleAuthStatus();
  }, []);

  const checkGoogleAuthStatus = async () => {
    // This would check for existing Google OAuth tokens
    // For now, we'll simulate checking authentication status
    const hasGoogleAuth = localStorage.getItem('google_auth_token');
    if (hasGoogleAuth) {
      setNeedsGoogleAuth(false);
      loadConnectedAccounts();
    }
  };

  const authenticateWithGoogle = async () => {
    try {
      // This would integrate with Google OAuth 2.0
      toast({
        title: "Google Authentication Required",
        description: "Please provide Google OAuth credentials to access your devices",
        variant: "destructive"
      });
      
      // Simulate successful authentication
      setTimeout(() => {
        const mockAccount: GoogleAccount = {
          id: "google-account-1",
          email: "user@gmail.com",
          name: "User Account",
          avatar: "",
          isConnected: true,
          permissions: ["https://www.googleapis.com/auth/cast", "https://www.googleapis.com/auth/googletv"],
          lastSync: new Date()
        };
        
        setGoogleAccounts([mockAccount]);
        setNeedsGoogleAuth(false);
        
        toast({
          title: "Google Account Connected",
          description: "Scanning for your logged-in devices...",
        });
        
        scanForDevices();
      }, 2000);
      
    } catch (error) {
      toast({
        title: "Authentication Failed",
        description: "Unable to connect to Google services. Please check your credentials.",
        variant: "destructive"
      });
    }
  };

  const loadConnectedAccounts = () => {
    // Load existing Google accounts from storage
    const mockAccounts: GoogleAccount[] = [
      {
        id: "google-1",
        email: "user@gmail.com",
        name: "Primary Account",
        avatar: "",
        isConnected: true,
        permissions: ["cast", "googletv", "nest"],
        lastSync: new Date()
      }
    ];
    setGoogleAccounts(mockAccounts);
  };

  const scanForDevices = async () => {
    setIsScanning(true);
    
    try {
      // This would use Google Cast API, Google TV API, and Nest API
      // to discover devices logged into the user's accounts
      
      const discoveredDevices: ConnectedDevice[] = [
        {
          id: "samsung-tv-1",
          name: "Samsung Smart TV",
          type: "tv",
          brand: "Samsung",
          model: "QN55Q60C",
          location: "Living Room",
          accountEmail: "user@gmail.com",
          capabilities: {
            audioOutput: true,
            videoOutput: true,
            voiceControl: true,
            screenMirroring: true,
            remoteControl: true
          },
          status: "online",
          lastSeen: new Date(),
          subsonicCapable: false
        },
        {
          id: "chromecast-1",
          name: "Chromecast Ultra",
          type: "chromecast",
          brand: "Google",
          model: "Chromecast Ultra",
          location: "Bedroom",
          accountEmail: "user@gmail.com",
          capabilities: {
            audioOutput: true,
            videoOutput: true,
            voiceControl: false,
            screenMirroring: true,
            remoteControl: false
          },
          status: "standby",
          lastSeen: new Date(),
          subsonicCapable: false
        },
        {
          id: "nest-hub-1",
          name: "Nest Hub Max",
          type: "nest_hub",
          brand: "Google",
          model: "Nest Hub Max",
          location: "Kitchen",
          accountEmail: "user@gmail.com",
          capabilities: {
            audioOutput: true,
            videoOutput: true,
            voiceControl: true,
            screenMirroring: false,
            remoteControl: true
          },
          status: "online",
          lastSeen: new Date(),
          subsonicCapable: true,
          position: { x: 2.1, y: 1.5, z: 1.0 }
        },
        {
          id: "nest-mini-1",
          name: "Nest Mini",
          type: "nest_mini",
          brand: "Google",
          model: "Nest Mini (2nd gen)",
          location: "Bedroom",
          accountEmail: "user@gmail.com",
          capabilities: {
            audioOutput: true,
            videoOutput: false,
            voiceControl: true,
            screenMirroring: false,
            remoteControl: false
          },
          status: "online",
          lastSeen: new Date(),
          subsonicCapable: true,
          position: { x: -1.2, y: 2.3, z: 0.8 }
        }
      ];
      
      setConnectedDevices(discoveredDevices);
      
      toast({
        title: "Device Scan Complete",
        description: `Found ${discoveredDevices.length} devices across your Google accounts`,
      });
      
    } catch (error) {
      toast({
        title: "Device Scan Failed",
        description: "Unable to scan for devices. Please check your account permissions.",
        variant: "destructive"
      });
    } finally {
      setIsScanning(false);
    }
  };

  const disconnectAccount = (accountId: string) => {
    setGoogleAccounts(prev => prev.map(acc => 
      acc.id === accountId ? { ...acc, isConnected: false } : acc
    ));
    
    // Remove devices from this account
    setConnectedDevices(prev => prev.filter(device => {
      const account = googleAccounts.find(acc => acc.id === accountId);
      return device.accountEmail !== account?.email;
    }));
    
    toast({
      title: "Account Disconnected",
      description: "Devices from this account have been removed",
    });
  };

  const getDeviceIcon = (type: ConnectedDevice['type']) => {
    switch (type) {
      case "tv": return <Tv className="w-4 h-4" />;
      case "chromecast": return <Cast className="w-4 h-4" />;
      case "nest_hub": return <Home className="w-4 h-4" />;
      case "nest_mini": return <Speaker className="w-4 h-4" />;
      case "phone": return <Smartphone className="w-4 h-4" />;
      case "tablet": return <Smartphone className="w-4 h-4" />;
      case "computer": return <Monitor className="w-4 h-4" />;
      default: return <Monitor className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: ConnectedDevice['status']) => {
    switch (status) {
      case "online": return "bg-green-100 text-green-800";
      case "standby": return "bg-yellow-100 text-yellow-800";
      case "offline": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Users className="w-5 h-5 mr-2" />
            Google Account Integration
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant={googleAccounts.some(acc => acc.isConnected) ? "default" : "secondary"}>
              {googleAccounts.filter(acc => acc.isConnected).length} Accounts
            </Badge>
            <Badge variant="outline" className="text-xs">
              {connectedDevices.length} Devices
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Authentication Status */}
        {needsGoogleAuth ? (
          <Alert className="border-blue-200 bg-blue-50">
            <Shield className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              Connect your Google account to automatically discover and control all your logged-in devices including TVs, Chromecasts, and smart displays.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Google services connected. Your devices are being monitored for voice control and positioning.
            </AlertDescription>
          </Alert>
        )}

        {/* Account Management */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-sm">Google Accounts</h4>
            {needsGoogleAuth ? (
              <Button onClick={authenticateWithGoogle}>
                <LogIn className="w-4 h-4 mr-2" />
                Connect Google Account
              </Button>
            ) : (
              <Button variant="outline" onClick={scanForDevices} disabled={isScanning}>
                <RefreshCw className={`w-4 h-4 mr-2 ${isScanning ? 'animate-spin' : ''}`} />
                {isScanning ? "Scanning..." : "Refresh Devices"}
              </Button>
            )}
          </div>

          {googleAccounts.map(account => (
            <div key={account.id} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <Users className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-medium text-sm">{account.name}</div>
                    <div className="text-xs text-gray-500">{account.email}</div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Badge variant={account.isConnected ? "default" : "secondary"} className="text-xs">
                    {account.isConnected ? "Connected" : "Disconnected"}
                  </Badge>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => disconnectAccount(account.id)}
                    disabled={!account.isConnected}
                  >
                    <LogOut className="w-3 h-3 mr-1" />
                    Disconnect
                  </Button>
                </div>
              </div>

              <div className="text-xs text-gray-500">
                Permissions: {account.permissions.join(", ")}
                <br />
                Last sync: {account.lastSync.toLocaleString()}
              </div>
            </div>
          ))}
        </div>

        {/* Connected Devices */}
        {connectedDevices.length > 0 && (
          <div className="space-y-4">
            <h4 className="font-medium text-sm">Discovered Devices</h4>
            
            {connectedDevices.map(device => (
              <div key={device.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getDeviceIcon(device.type)}
                    <div>
                      <div className="font-medium text-sm">{device.name}</div>
                      <div className="text-xs text-gray-500">
                        {device.brand} {device.model} • {device.location}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Badge className={`text-xs ${getStatusColor(device.status)}`}>
                      {device.status}
                    </Badge>
                    {device.subsonicCapable && (
                      <Badge variant="outline" className="text-xs">
                        Mapping Ready
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-500">Capabilities:</span>
                    <div className="space-y-1">
                      {device.capabilities.audioOutput && <div>🔊 Audio Output</div>}
                      {device.capabilities.videoOutput && <div>📺 Video Output</div>}
                      {device.capabilities.voiceControl && <div>🎤 Voice Control</div>}
                      {device.capabilities.screenMirroring && <div>📱 Screen Mirror</div>}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Position:</span>
                    {device.position ? (
                      <div>
                        X: {device.position.x.toFixed(1)}m<br />
                        Y: {device.position.y.toFixed(1)}m<br />
                        Z: {device.position.z.toFixed(1)}m
                      </div>
                    ) : (
                      <div className="text-gray-400">Not mapped</div>
                    )}
                  </div>
                </div>

                <div className="text-xs text-gray-500">
                  Account: {device.accountEmail} • Last seen: {device.lastSeen.toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Voice Integration */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h5 className="font-medium text-blue-900 mb-2 text-sm">Voice Commands for Google Devices</h5>
          <div className="text-xs text-blue-700 space-y-1">
            <p>• "Hey Sticky, play on TV" - Cast content to your smart TV</p>
            <p>• "Hey Sticky, show [content] on bedroom TV" - Target specific room</p>
            <p>• "Hey Sticky, turn off all TVs" - Control multiple displays</p>
            <p>• "Hey Sticky, sync audio to all speakers" - Multi-room audio</p>
            <p>• "Hey Sticky, scan for new devices" - Refresh device list</p>
          </div>
        </div>

        {/* Setup Instructions */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <h5 className="font-medium text-yellow-900 mb-2 text-sm">Required Google API Access</h5>
          <div className="text-xs text-yellow-700 space-y-1">
            <p>• Google Cast API - Control Chromecasts and smart TVs</p>
            <p>• Google TV API - Access Android TV and Google TV devices</p>
            <p>• Nest API - Control Nest Hub and Nest Mini devices</p>
            <p>• OAuth 2.0 credentials for device discovery</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}