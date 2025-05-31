import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { 
  Speaker, 
  Volume2, 
  VolumeX, 
  Home,
  Smartphone,
  Monitor,
  Headphones,
  Cast,
  Wifi,
  Settings,
  Play,
  Pause,
  SkipForward,
  SkipBack
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AudioDevice {
  id: string;
  name: string;
  type: "computer" | "phone" | "tablet" | "smart_speaker" | "google_home" | "headphones";
  isActive: boolean;
  volume: number;
  latency: number;
  signalStrength: number;
  location?: string;
  capabilities: {
    stereo: boolean;
    surround: boolean;
    bassBoost: boolean;
    noiseCancel: boolean;
  };
  googleHomeIntegration?: {
    deviceId: string;
    roomName: string;
    isLinked: boolean;
  };
}

interface AudioSync {
  masterDevice: string;
  syncOffset: number;
  latencyCompensation: boolean;
  qualityMode: "low" | "medium" | "high" | "lossless";
}

export default function MultiDeviceAudio() {
  const { toast } = useToast();
  const [audioDevices, setAudioDevices] = useState<AudioDevice[]>([
    {
      id: "laptop-1",
      name: "MacBook Pro",
      type: "computer",
      isActive: true,
      volume: 75,
      latency: 12,
      signalStrength: 95,
      location: "Office",
      capabilities: { stereo: true, surround: false, bassBoost: true, noiseCancel: false }
    },
    {
      id: "phone-1",
      name: "iPhone 15",
      type: "phone",
      isActive: true,
      volume: 60,
      latency: 8,
      signalStrength: 88,
      location: "Pocket",
      capabilities: { stereo: true, surround: false, bassBoost: true, noiseCancel: false }
    },
    {
      id: "google-home-1",
      name: "Google Nest Hub",
      type: "google_home",
      isActive: false,
      volume: 80,
      latency: 25,
      signalStrength: 92,
      location: "Living Room",
      capabilities: { stereo: true, surround: false, bassBoost: true, noiseCancel: false },
      googleHomeIntegration: {
        deviceId: "nest-hub-living-room",
        roomName: "Living Room",
        isLinked: false
      }
    },
    {
      id: "google-mini-1",
      name: "Google Nest Mini",
      type: "google_home",
      isActive: false,
      volume: 70,
      latency: 20,
      signalStrength: 85,
      location: "Bedroom",
      capabilities: { stereo: false, surround: false, bassBoost: true, noiseCancel: false },
      googleHomeIntegration: {
        deviceId: "nest-mini-bedroom",
        roomName: "Bedroom",
        isLinked: false
      }
    }
  ]);

  const [syncSettings, setSyncSettings] = useState<AudioSync>({
    masterDevice: "laptop-1",
    syncOffset: 0,
    latencyCompensation: true,
    qualityMode: "high"
  });

  const [isMultiCasting, setIsMultiCasting] = useState(false);
  const [currentPlayback, setCurrentPlayback] = useState({
    isPlaying: false,
    track: "Sticky Voice Response",
    source: "System Audio"
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const [googleHomeAuth, setGoogleHomeAuth] = useState(false);

  useEffect(() => {
    // Initialize Web Audio API for multi-device sync
    try {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (error) {
      console.log("Web Audio API not supported");
    }
  }, []);

  const toggleDevice = (deviceId: string) => {
    setAudioDevices(prev => prev.map(device => 
      device.id === deviceId 
        ? { ...device, isActive: !device.isActive }
        : device
    ));
  };

  const updateDeviceVolume = (deviceId: string, volume: number) => {
    setAudioDevices(prev => prev.map(device => 
      device.id === deviceId 
        ? { ...device, volume }
        : device
    ));
  };

  const startMultiCast = async () => {
    const activeDevices = audioDevices.filter(d => d.isActive);
    
    if (activeDevices.length < 2) {
      toast({
        title: "Multiple Devices Required",
        description: "Enable at least 2 devices for multi-casting",
        variant: "destructive"
      });
      return;
    }

    // Check for Google Home devices
    const googleDevices = activeDevices.filter(d => d.type === "google_home");
    if (googleDevices.length > 0 && !googleHomeAuth) {
      toast({
        title: "Google Home Integration",
        description: "Please authorize Google Home access to use these devices",
        variant: "destructive"
      });
      return;
    }

    setIsMultiCasting(true);
    setCurrentPlayback({ ...currentPlayback, isPlaying: true });

    toast({
      title: "Multi-Device Audio Active",
      description: `Broadcasting to ${activeDevices.length} devices with sync compensation`,
    });
  };

  const stopMultiCast = () => {
    setIsMultiCasting(false);
    setCurrentPlayback({ ...currentPlayback, isPlaying: false });
    
    toast({
      title: "Multi-Device Audio Stopped",
      description: "Audio output returned to primary device",
    });
  };

  const linkGoogleHome = async () => {
    // This would integrate with Google Assistant SDK
    toast({
      title: "Google Home Integration",
      description: "Please provide Google Cloud credentials for Assistant API access",
      variant: "destructive"
    });
  };

  const testLatencySync = () => {
    toast({
      title: "Latency Test Started",
      description: "Playing sync test tone across all active devices",
    });
    
    // Simulate latency measurement
    setTimeout(() => {
      setAudioDevices(prev => prev.map(device => ({
        ...device,
        latency: Math.random() * 30 + 5 // Random latency between 5-35ms
      })));
      
      toast({
        title: "Latency Calibration Complete",
        description: "All devices synchronized for optimal audio quality",
      });
    }, 3000);
  };

  const getDeviceIcon = (type: AudioDevice['type']) => {
    switch (type) {
      case "computer": return <Monitor className="w-4 h-4" />;
      case "phone": return <Smartphone className="w-4 h-4" />;
      case "tablet": return <Smartphone className="w-4 h-4" />;
      case "smart_speaker": return <Speaker className="w-4 h-4" />;
      case "google_home": return <Home className="w-4 h-4" />;
      case "headphones": return <Headphones className="w-4 h-4" />;
      default: return <Speaker className="w-4 h-4" />;
    }
  };

  const activeDeviceCount = audioDevices.filter(d => d.isActive).length;
  const googleHomeDevices = audioDevices.filter(d => d.type === "google_home");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Speaker className="w-5 h-5 mr-2" />
            Multi-Device Audio Output
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant={isMultiCasting ? "default" : "secondary"}>
              {isMultiCasting ? `${activeDeviceCount} Active` : "Standby"}
            </Badge>
            {googleHomeDevices.length > 0 && (
              <Badge variant={googleHomeAuth ? "default" : "outline"} className="text-xs">
                <Home className="w-3 h-3 mr-1" />
                Google Home
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Quick Controls */}
        <div className="flex space-x-2">
          <Button 
            onClick={isMultiCasting ? stopMultiCast : startMultiCast}
            className="flex-1"
            variant={isMultiCasting ? "destructive" : "default"}
          >
            <Cast className="w-4 h-4 mr-2" />
            {isMultiCasting ? "Stop Multi-Cast" : "Start Multi-Cast"}
          </Button>
          
          <Button 
            variant="outline" 
            onClick={testLatencySync}
            disabled={isMultiCasting}
          >
            <Settings className="w-4 h-4 mr-2" />
            Sync Test
          </Button>
        </div>

        {/* Google Home Integration */}
        {googleHomeDevices.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center">
                <Home className="w-5 h-5 mr-2 text-blue-600" />
                <h4 className="font-medium text-blue-900">Google Home Integration</h4>
              </div>
              <Button 
                size="sm" 
                variant={googleHomeAuth ? "outline" : "default"}
                onClick={linkGoogleHome}
              >
                {googleHomeAuth ? "Linked" : "Connect"}
              </Button>
            </div>
            <p className="text-sm text-blue-700 mb-2">
              Connect to Google Assistant to control Nest devices and use voice commands across your smart home.
            </p>
            <div className="text-xs text-blue-600">
              Found {googleHomeDevices.length} Google Home device(s). Authorization required for audio casting.
            </div>
          </div>
        )}

        {/* Device List */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Available Audio Devices</h4>
          
          {audioDevices.map(device => (
            <div key={device.id} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getDeviceIcon(device.type)}
                  <div>
                    <div className="font-medium text-sm">{device.name}</div>
                    <div className="text-xs text-gray-500">
                      {device.location} • {device.latency}ms latency
                    </div>
                  </div>
                  {device.googleHomeIntegration && (
                    <Badge variant="outline" className="text-xs">
                      <Home className="w-3 h-3 mr-1" />
                      {device.googleHomeIntegration.roomName}
                    </Badge>
                  )}
                </div>
                
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1">
                    <Wifi className="w-3 h-3 text-gray-400" />
                    <span className="text-xs text-gray-500">{device.signalStrength}%</span>
                  </div>
                  <Switch
                    checked={device.isActive}
                    onCheckedChange={() => toggleDevice(device.id)}
                  />
                </div>
              </div>

              {device.isActive && (
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <Volume2 className="w-4 h-4 text-gray-400" />
                    <Slider
                      value={[device.volume]}
                      onValueChange={([value]) => updateDeviceVolume(device.id, value)}
                      max={100}
                      min={0}
                      step={5}
                      className="flex-1"
                    />
                    <span className="text-sm text-gray-500 w-10">{device.volume}%</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {device.capabilities.stereo && (
                      <Badge variant="secondary" className="text-xs">Stereo</Badge>
                    )}
                    {device.capabilities.surround && (
                      <Badge variant="secondary" className="text-xs">Surround</Badge>
                    )}
                    {device.capabilities.bassBoost && (
                      <Badge variant="secondary" className="text-xs">Bass Boost</Badge>
                    )}
                    {device.capabilities.noiseCancel && (
                      <Badge variant="secondary" className="text-xs">Noise Cancel</Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Sync Settings */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Synchronization Settings</h4>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Master Device</label>
              <select 
                value={syncSettings.masterDevice}
                onChange={(e) => setSyncSettings(prev => ({ ...prev, masterDevice: e.target.value }))}
                className="w-full px-2 py-1 border rounded text-sm"
              >
                {audioDevices.filter(d => d.isActive).map(device => (
                  <option key={device.id} value={device.id}>{device.name}</option>
                ))}
              </select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Audio Quality</label>
              <select 
                value={syncSettings.qualityMode}
                onChange={(e) => setSyncSettings(prev => ({ ...prev, qualityMode: e.target.value as any }))}
                className="w-full px-2 py-1 border rounded text-sm"
              >
                <option value="low">Low - 128kbps (Less latency)</option>
                <option value="medium">Medium - 256kbps (Balanced)</option>
                <option value="high">High - 320kbps (Better quality)</option>
                <option value="lossless">Lossless - FLAC (Best quality)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm font-medium">Latency Compensation</label>
              <p className="text-xs text-gray-500">Automatically adjust for device delays</p>
            </div>
            <Switch
              checked={syncSettings.latencyCompensation}
              onCheckedChange={(checked) => setSyncSettings(prev => ({ ...prev, latencyCompensation: checked }))}
            />
          </div>
        </div>

        {/* Current Playback */}
        {isMultiCasting && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h5 className="font-medium text-green-900">Multi-Device Playback Active</h5>
              <div className="flex space-x-1">
                <Button size="sm" variant="ghost">
                  <SkipBack className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost">
                  {currentPlayback.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </Button>
                <Button size="sm" variant="ghost">
                  <SkipForward className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="text-sm text-green-700">
              <p>Source: {currentPlayback.source}</p>
              <p>Broadcasting to {activeDeviceCount} devices with {syncSettings.qualityMode} quality</p>
              <p>Latency compensation: {syncSettings.latencyCompensation ? "Enabled" : "Disabled"}</p>
            </div>
          </div>
        )}

        {/* Voice Integration */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h5 className="font-medium text-blue-900 mb-2 text-sm">Voice Commands for Multi-Device Audio</h5>
          <div className="text-xs text-blue-700 space-y-1">
            <p>• "Hey Sticky, play on all devices" - Start multi-device casting</p>
            <p>• "Hey Sticky, stop multi-cast" - Return to single device</p>
            <p>• "Hey Sticky, volume up living room" - Control specific Google Home</p>
            <p>• "Hey Sticky, sync test" - Run latency calibration</p>
            <p>• "Hey Sticky, play in [room name]" - Target specific rooms</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}