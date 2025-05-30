import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Smartphone, 
  Monitor, 
  Tablet, 
  Wifi, 
  CheckCircle, 
  Clock, 
  Zap,
  Shield,
  Radio,
  Bluetooth,
  QrCode
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface PairableDevice {
  id: string;
  name: string;
  type: 'phone' | 'tablet' | 'computer' | 'speaker';
  proximity: number; // 0-100, higher = closer
  pairingMethod: 'nfc' | 'bluetooth' | 'wifi' | 'qr';
  capabilities: {
    microphone: boolean;
    speaker: boolean;
    camera: boolean;
    processing: boolean;
  };
  batteryLevel?: number;
  isSecure: boolean;
  lastSeen: Date;
}

interface PairingSession {
  id: string;
  deviceId: string;
  method: string;
  progress: number;
  status: 'detecting' | 'authenticating' | 'configuring' | 'completed' | 'failed';
  startTime: Date;
  securityKeys?: {
    voiceKey: string;
    deviceKey: string;
    networkKey: string;
  };
}

export default function NFCDevicePairing() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isPairingMode, setIsPairingMode] = useState(false);
  const [nearbyDevices, setNearbyDevices] = useState<PairableDevice[]>([]);
  const [activePairing, setActivePairing] = useState<PairingSession | null>(null);
  const [pairingHistory, setPairingHistory] = useState<{device: string, timestamp: Date, method: string}[]>([]);
  const proximityCheckRef = useRef<NodeJS.Timeout | null>(null);
  const nfcSimulationRef = useRef<boolean>(false);

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case "phone": return <Smartphone className="w-5 h-5" />;
      case "tablet": return <Tablet className="w-5 h-5" />;
      case "speaker": return <Radio className="w-5 h-5" />;
      default: return <Monitor className="w-5 h-5" />;
    }
  };

  const getPairingIcon = (method: string) => {
    switch (method) {
      case "nfc": return <Zap className="w-4 h-4" />;
      case "bluetooth": return <Bluetooth className="w-4 h-4" />;
      case "qr": return <QrCode className="w-4 h-4" />;
      default: return <Wifi className="w-4 h-4" />;
    }
  };

  const simulateNearbyDevices = () => {
    const mockDevices: PairableDevice[] = [
      {
        id: "phone-user-001",
        name: "iPhone 15 Pro",
        type: "phone",
        proximity: Math.random() * 40 + 60, // 60-100% proximity
        pairingMethod: "nfc",
        capabilities: { microphone: true, speaker: true, camera: true, processing: false },
        batteryLevel: Math.floor(Math.random() * 40 + 60),
        isSecure: true,
        lastSeen: new Date()
      },
      {
        id: "tablet-living-001",
        name: "iPad Air",
        type: "tablet", 
        proximity: Math.random() * 30 + 50, // 50-80% proximity
        pairingMethod: "wifi",
        capabilities: { microphone: true, speaker: true, camera: true, processing: true },
        batteryLevel: Math.floor(Math.random() * 30 + 70),
        isSecure: true,
        lastSeen: new Date()
      },
      {
        id: "speaker-kitchen-001",
        name: "HomePod Mini",
        type: "speaker",
        proximity: Math.random() * 20 + 30, // 30-50% proximity
        pairingMethod: "bluetooth",
        capabilities: { microphone: true, speaker: true, camera: false, processing: false },
        isSecure: false,
        lastSeen: new Date()
      }
    ];

    setNearbyDevices(mockDevices.filter(d => d.proximity > 40)); // Only show devices with good proximity
  };

  const startPairingMode = () => {
    setIsPairingMode(true);
    simulateNearbyDevices();
    
    // Simulate continuous proximity detection
    proximityCheckRef.current = setInterval(() => {
      if (nfcSimulationRef.current) return;
      
      setNearbyDevices(prev => prev.map(device => ({
        ...device,
        proximity: Math.max(10, device.proximity + (Math.random() - 0.5) * 10),
        lastSeen: new Date()
      })));
    }, 2000);

    toast({
      title: "Pairing Mode Active",
      description: "Bring devices close to automatically detect and pair",
    });
  };

  const stopPairingMode = () => {
    setIsPairingMode(false);
    setNearbyDevices([]);
    if (proximityCheckRef.current) {
      clearInterval(proximityCheckRef.current);
      proximityCheckRef.current = null;
    }
  };

  const createDeviceMutation = useMutation({
    mutationFn: async (deviceData: any) => {
      return await apiRequest("/api/devices", "POST", deviceData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
    },
  });

  const initiateQuickPair = async (device: PairableDevice) => {
    nfcSimulationRef.current = true;
    
    const session: PairingSession = {
      id: Math.random().toString(36),
      deviceId: device.id,
      method: device.pairingMethod,
      progress: 0,
      status: 'detecting',
      startTime: new Date(),
      securityKeys: {
        voiceKey: Math.random().toString(36).substring(2, 15),
        deviceKey: Math.random().toString(36).substring(2, 15),
        networkKey: Math.random().toString(36).substring(2, 15)
      }
    };

    setActivePairing(session);

    // Simulate pairing process stages
    const stages = [
      { status: 'detecting', progress: 25, duration: 800, message: 'Device detected' },
      { status: 'authenticating', progress: 50, duration: 1200, message: 'Authenticating device' },
      { status: 'configuring', progress: 75, duration: 1000, message: 'Configuring voice network' },
      { status: 'completed', progress: 100, duration: 500, message: 'Pairing completed' }
    ];

    for (const stage of stages) {
      await new Promise(resolve => setTimeout(resolve, stage.duration));
      
      setActivePairing(prev => prev ? {
        ...prev,
        status: stage.status as any,
        progress: stage.progress
      } : null);

      if (stage.status === 'completed') {
        // Add device to the system
        try {
          await createDeviceMutation.mutateAsync({
            name: device.name,
            osType: device.type === 'phone' ? 'ios' : device.type === 'tablet' ? 'ios' : 'linux',
            status: 'online',
            capabilities: JSON.stringify(device.capabilities),
            pairingMethod: device.pairingMethod,
            securityLevel: device.isSecure ? 'high' : 'medium'
          });

          setPairingHistory(prev => [
            { device: device.name, timestamp: new Date(), method: device.pairingMethod },
            ...prev.slice(0, 4)
          ]);

          toast({
            title: "Device Paired Successfully",
            description: `${device.name} is now part of your Sticky voice network`,
          });
        } catch (error) {
          toast({
            title: "Pairing Failed",
            description: "Failed to add device to network",
            variant: "destructive",
          });
        }
      }
    }

    // Clean up
    setTimeout(() => {
      setActivePairing(null);
      nfcSimulationRef.current = false;
      // Remove the paired device from nearby list
      setNearbyDevices(prev => prev.filter(d => d.id !== device.id));
    }, 1500);
  };

  useEffect(() => {
    return () => {
      if (proximityCheckRef.current) {
        clearInterval(proximityCheckRef.current);
      }
    };
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Zap className="w-5 h-5 mr-2" />
            Quick Device Pairing
          </div>
          <Button
            onClick={isPairingMode ? stopPairingMode : startPairingMode}
            variant={isPairingMode ? "destructive" : "default"}
            size="sm"
          >
            {isPairingMode ? "Stop Pairing" : "Start Pairing"}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isPairingMode ? (
          <div className="text-center py-6">
            <Zap className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="font-medium text-gray-900 mb-2">Quick Device Pairing</h3>
            <p className="text-sm text-gray-500 mb-4">
              Enable pairing mode to automatically detect nearby devices and add them to your Sticky voice network
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs text-gray-600">
              <div className="flex items-center justify-center space-x-1">
                <Zap className="w-3 h-3" />
                <span>Tap-to-pair</span>
              </div>
              <div className="flex items-center justify-center space-x-1">
                <Bluetooth className="w-3 h-3" />
                <span>Bluetooth</span>
              </div>
              <div className="flex items-center justify-center space-x-1">
                <Wifi className="w-3 h-3" />
                <span>WiFi Direct</span>
              </div>
              <div className="flex items-center justify-center space-x-1">
                <QrCode className="w-3 h-3" />
                <span>QR Code</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Active Pairing Session */}
            {activePairing && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-blue-900">Pairing in Progress</h4>
                  <Badge variant="secondary" className="text-xs">
                    {activePairing.method.toUpperCase()}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-700">
                      {nearbyDevices.find(d => d.id === activePairing.deviceId)?.name}
                    </span>
                    <span className="text-blue-600">{activePairing.progress}%</span>
                  </div>
                  <Progress value={activePairing.progress} className="h-2" />
                  <p className="text-xs text-blue-600 capitalize">
                    {activePairing.status.replace('_', ' ')}...
                  </p>
                </div>
                
                {activePairing.status === 'completed' && (
                  <div className="mt-3 flex items-center text-sm text-green-600">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Device successfully added to voice network
                  </div>
                )}
              </div>
            )}

            {/* Nearby Devices */}
            <div>
              <h4 className="font-medium mb-3">Nearby Devices</h4>
              {nearbyDevices.length > 0 ? (
                <div className="space-y-3">
                  {nearbyDevices
                    .sort((a, b) => b.proximity - a.proximity)
                    .map(device => (
                    <div 
                      key={device.id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        {getDeviceIcon(device.type)}
                        <div>
                          <p className="font-medium text-sm">{device.name}</p>
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <span>Proximity: {Math.round(device.proximity)}%</span>
                            {device.batteryLevel && (
                              <span>Battery: {device.batteryLevel}%</span>
                            )}
                            {device.isSecure && (
                              <Shield className="w-3 h-3 text-green-600" />
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <div className="flex items-center space-x-1">
                          {getPairingIcon(device.pairingMethod)}
                          <span className="text-xs text-gray-500 capitalize">
                            {device.pairingMethod}
                          </span>
                        </div>
                        <Button
                          onClick={() => initiateQuickPair(device)}
                          disabled={!!activePairing}
                          size="sm"
                          className="text-xs"
                        >
                          Pair
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Alert>
                  <Clock className="h-4 w-4" />
                  <AlertDescription>
                    Scanning for nearby devices... Bring devices close to detect them.
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Pairing Instructions */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <h5 className="font-medium text-yellow-900 mb-2">Quick Pairing Tips</h5>
              <ul className="text-xs text-yellow-700 space-y-1">
                <li>• For phones/tablets: Bring device within 2 feet and tap pair</li>
                <li>• For speakers: Ensure Bluetooth is enabled</li>
                <li>• For computers: Connect to same WiFi network</li>
                <li>• Secure devices require voice verification</li>
              </ul>
            </div>
          </div>
        )}

        {/* Pairing History */}
        {pairingHistory.length > 0 && (
          <div className="border-t pt-4">
            <h5 className="font-medium mb-2">Recent Pairings</h5>
            <div className="space-y-2">
              {pairingHistory.map((entry, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{entry.device}</span>
                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                    {getPairingIcon(entry.method)}
                    <span>{entry.timestamp.toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}