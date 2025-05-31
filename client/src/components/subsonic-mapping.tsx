import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { 
  Radar, 
  MapPin, 
  Radio,
  Volume,
  VolumeX,
  Target,
  Waves,
  Compass,
  Navigation,
  Zap,
  Settings,
  RefreshCw,
  Eye,
  EyeOff
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DevicePosition {
  deviceId: string;
  name: string;
  type: "computer" | "phone" | "tablet" | "speaker";
  coordinates: { x: number; y: number; z: number };
  distance: number;
  angle: number;
  signalStrength: number;
  lastPing: Date;
  isActive: boolean;
  subsonicCapable: boolean;
  calibrationStatus: "not_calibrated" | "calibrating" | "calibrated" | "error";
}

interface SubsonicMapping {
  frequency: number;
  amplitude: number;
  pulseInterval: number;
  triangulationAccuracy: number;
  soundSpeedCompensation: number;
  environmentalCorrection: number;
}

interface RoomMapping {
  dimensions: { width: number; height: number; depth: number };
  obstacles: { x: number; y: number; width: number; height: number }[];
  acousticProperties: {
    reverberation: number;
    absorption: number;
    reflection: number;
  };
  calibrationPoints: { x: number; y: number; deviceId: string }[];
}

export default function SubsonicMapping() {
  const { toast } = useToast();
  const [devices, setDevices] = useState<DevicePosition[]>([
    {
      deviceId: "laptop-1",
      name: "MacBook Pro",
      type: "computer",
      coordinates: { x: 0, y: 0, z: 0 },
      distance: 0,
      angle: 0,
      signalStrength: 100,
      lastPing: new Date(),
      isActive: true,
      subsonicCapable: true,
      calibrationStatus: "calibrated"
    },
    {
      deviceId: "phone-1",
      name: "iPhone 15",
      type: "phone",
      coordinates: { x: 1.2, y: 0.8, z: 0 },
      distance: 1.44,
      angle: 33.7,
      signalStrength: 85,
      lastPing: new Date(),
      isActive: true,
      subsonicCapable: true,
      calibrationStatus: "calibrated"
    },
    {
      deviceId: "tablet-1",
      name: "iPad Pro",
      type: "tablet",
      coordinates: { x: -0.5, y: 1.5, z: 0 },
      distance: 1.58,
      angle: 108.4,
      signalStrength: 78,
      lastPing: new Date(),
      isActive: false,
      subsonicCapable: true,
      calibrationStatus: "not_calibrated"
    }
  ]);

  const [mappingSettings, setMappingSettings] = useState<SubsonicMapping>({
    frequency: 18500, // Hz - Above human hearing range
    amplitude: 0.3,   // Amplitude level
    pulseInterval: 250, // ms between pulses
    triangulationAccuracy: 0.05, // meters
    soundSpeedCompensation: 343, // m/s at room temperature
    environmentalCorrection: 1.0
  });

  const [roomMapping, setRoomMapping] = useState<RoomMapping>({
    dimensions: { width: 4.5, height: 3.0, depth: 6.0 },
    obstacles: [
      { x: 1.5, y: 1.0, width: 0.8, height: 0.5 },
      { x: 3.0, y: 2.0, width: 1.0, height: 0.3 }
    ],
    acousticProperties: {
      reverberation: 0.25,
      absorption: 0.15,
      reflection: 0.60
    },
    calibrationPoints: []
  });

  const [isMappingActive, setIsMappingActive] = useState(false);
  const [showVisualization, setShowVisualization] = useState(true);
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    // Initialize Web Audio API for subsonic generation and detection
    try {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Create analyser for frequency detection
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 8192;
      analyserRef.current.connect(audioContextRef.current.destination);
    } catch (error) {
      console.log("Web Audio API initialization failed");
    }

    return () => {
      stopSubsonicMapping();
    };
  }, []);

  const startSubsonicMapping = async () => {
    if (!audioContextRef.current) {
      toast({
        title: "Audio System Unavailable",
        description: "Web Audio API not supported on this device",
        variant: "destructive"
      });
      return;
    }

    try {
      // Request microphone access for listening
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 48000,
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });

      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current!);

      // Start subsonic pulse generation
      generateSubsonicPulse();
      setIsMappingActive(true);

      toast({
        title: "Subsonic Mapping Started",
        description: `Broadcasting at ${mappingSettings.frequency}Hz for triangulation`,
      });

      // Start triangulation process
      startTriangulation();

    } catch (error) {
      toast({
        title: "Microphone Access Required",
        description: "Please allow microphone access for acoustic triangulation",
        variant: "destructive"
      });
    }
  };

  const stopSubsonicMapping = () => {
    if (oscillatorRef.current) {
      oscillatorRef.current.stop();
      oscillatorRef.current = null;
    }
    setIsMappingActive(false);
    
    toast({
      title: "Subsonic Mapping Stopped",
      description: "Device triangulation disabled",
    });
  };

  const generateSubsonicPulse = () => {
    if (!audioContextRef.current) return;

    // Create subsonic oscillator
    oscillatorRef.current = audioContextRef.current.createOscillator();
    const gainNode = audioContextRef.current.createGain();

    oscillatorRef.current.frequency.setValueAtTime(
      mappingSettings.frequency, 
      audioContextRef.current.currentTime
    );
    oscillatorRef.current.type = 'sine';

    // Set very low amplitude - inaudible but detectable
    gainNode.gain.setValueAtTime(
      mappingSettings.amplitude * 0.1, 
      audioContextRef.current.currentTime
    );

    oscillatorRef.current.connect(gainNode);
    gainNode.connect(audioContextRef.current.destination);
    oscillatorRef.current.start();
  };

  const startTriangulation = () => {
    const triangulateDevices = () => {
      if (!isMappingActive) return;

      // Simulate triangulation calculations
      setDevices(prev => prev.map(device => {
        if (!device.isActive || !device.subsonicCapable) return device;

        // Simulate time-of-flight measurements
        const timeDelay = device.distance / mappingSettings.soundSpeedCompensation;
        const newDistance = device.distance + (Math.random() - 0.5) * 0.02; // Small variance
        const newAngle = device.angle + (Math.random() - 0.5) * 2; // Angle adjustment

        // Update coordinates based on triangulation
        const newX = Math.cos(newAngle * Math.PI / 180) * newDistance;
        const newY = Math.sin(newAngle * Math.PI / 180) * newDistance;

        return {
          ...device,
          coordinates: { x: newX, y: newY, z: device.coordinates.z },
          distance: newDistance,
          angle: newAngle,
          lastPing: new Date(),
          signalStrength: Math.max(20, 100 - (newDistance * 30))
        };
      }));
    };

    const interval = setInterval(triangulateDevices, mappingSettings.pulseInterval);
    
    // Cleanup interval when mapping stops
    setTimeout(() => {
      if (!isMappingActive) clearInterval(interval);
    }, 100);
  };

  const calibrateDevice = (deviceId: string) => {
    setDevices(prev => prev.map(device => 
      device.deviceId === deviceId 
        ? { ...device, calibrationStatus: "calibrating" }
        : device
    ));

    // Simulate calibration process
    setTimeout(() => {
      setDevices(prev => prev.map(device => 
        device.deviceId === deviceId 
          ? { ...device, calibrationStatus: "calibrated" }
          : device
      ));
      
      toast({
        title: "Device Calibrated",
        description: `${devices.find(d => d.deviceId === deviceId)?.name} positioned successfully`,
      });
    }, 3000);
  };

  const updateMappingSetting = (key: keyof SubsonicMapping, value: number) => {
    setMappingSettings(prev => ({ ...prev, [key]: value }));
    
    // Restart pulse generation with new settings if active
    if (isMappingActive && oscillatorRef.current) {
      oscillatorRef.current.frequency.setValueAtTime(
        key === 'frequency' ? value : mappingSettings.frequency,
        audioContextRef.current!.currentTime
      );
    }
  };

  const getDeviceIcon = (type: DevicePosition['type']) => {
    switch (type) {
      case "computer": return "💻";
      case "phone": return "📱";
      case "tablet": return "📱";
      case "speaker": return "🔊";
      default: return "📟";
    }
  };

  const getCalibrationColor = (status: DevicePosition['calibrationStatus']) => {
    switch (status) {
      case "calibrated": return "text-green-600";
      case "calibrating": return "text-yellow-600";
      case "error": return "text-red-600";
      default: return "text-gray-600";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Radar className="w-5 h-5 mr-2" />
            Subsonic Device Mapping
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant={isMappingActive ? "default" : "secondary"}>
              {isMappingActive ? "Mapping Active" : "Standby"}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {mappingSettings.frequency}Hz
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Control Panel */}
        <div className="flex space-x-2">
          <Button 
            onClick={isMappingActive ? stopSubsonicMapping : startSubsonicMapping}
            className="flex-1"
            variant={isMappingActive ? "destructive" : "default"}
          >
            <Waves className="w-4 h-4 mr-2" />
            {isMappingActive ? "Stop Mapping" : "Start Mapping"}
          </Button>
          
          <Button 
            variant="outline" 
            onClick={() => setShowVisualization(!showVisualization)}
          >
            {showVisualization ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </Button>
        </div>

        {/* Subsonic Settings */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Subsonic Configuration</h4>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <label className="text-sm">Frequency (Hz)</label>
                <span className="text-xs text-gray-500">{mappingSettings.frequency}</span>
              </div>
              <Slider
                value={[mappingSettings.frequency]}
                onValueChange={([value]) => updateMappingSetting('frequency', value)}
                max={22000}
                min={16000}
                step={100}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <label className="text-sm">Pulse Interval (ms)</label>
                <span className="text-xs text-gray-500">{mappingSettings.pulseInterval}</span>
              </div>
              <Slider
                value={[mappingSettings.pulseInterval]}
                onValueChange={([value]) => updateMappingSetting('pulseInterval', value)}
                max={1000}
                min={50}
                step={25}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <label className="text-sm">Triangulation Accuracy (cm)</label>
                <span className="text-xs text-gray-500">{(mappingSettings.triangulationAccuracy * 100).toFixed(1)}</span>
              </div>
              <Slider
                value={[mappingSettings.triangulationAccuracy * 100]}
                onValueChange={([value]) => updateMappingSetting('triangulationAccuracy', value / 100)}
                max={10}
                min={1}
                step={0.5}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <label className="text-sm">Environmental Correction</label>
                <span className="text-xs text-gray-500">{mappingSettings.environmentalCorrection.toFixed(2)}</span>
              </div>
              <Slider
                value={[mappingSettings.environmentalCorrection * 100]}
                onValueChange={([value]) => updateMappingSetting('environmentalCorrection', value / 100)}
                max={150}
                min={50}
                step={5}
                className="w-full"
              />
            </div>
          </div>
        </div>

        {/* Device Positions */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Detected Devices</h4>
          
          {devices.map(device => (
            <div key={device.deviceId} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="text-lg">{getDeviceIcon(device.type)}</span>
                  <div>
                    <div className="font-medium text-sm">{device.name}</div>
                    <div className="text-xs text-gray-500">
                      Distance: {device.distance.toFixed(2)}m • Angle: {device.angle.toFixed(1)}°
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Badge variant={device.isActive ? "default" : "secondary"} className="text-xs">
                    {device.isActive ? "Active" : "Inactive"}
                  </Badge>
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${getCalibrationColor(device.calibrationStatus)}`}
                  >
                    {device.calibrationStatus}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-gray-500">Position:</span>
                  <div>X: {device.coordinates.x.toFixed(2)}m</div>
                  <div>Y: {device.coordinates.y.toFixed(2)}m</div>
                  <div>Z: {device.coordinates.z.toFixed(2)}m</div>
                </div>
                <div>
                  <span className="text-gray-500">Signal:</span>
                  <div>{device.signalStrength}%</div>
                  <div>Last: {device.lastPing.toLocaleTimeString()}</div>
                </div>
                <div className="flex items-center">
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => calibrateDevice(device.deviceId)}
                    disabled={device.calibrationStatus === "calibrating"}
                  >
                    <Target className="w-3 h-3 mr-1" />
                    {device.calibrationStatus === "calibrating" ? "Calibrating..." : "Calibrate"}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 2D Visualization */}
        {showVisualization && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">Room Layout</h4>
            <div className="border rounded-lg p-4 bg-gray-50 relative" style={{ height: "300px" }}>
              <svg width="100%" height="100%" viewBox="0 0 450 300">
                {/* Room boundaries */}
                <rect x="10" y="10" width="430" height="280" fill="none" stroke="#e5e7eb" strokeWidth="2" />
                
                {/* Obstacles */}
                {roomMapping.obstacles.map((obstacle, i) => (
                  <rect 
                    key={i}
                    x={10 + (obstacle.x / roomMapping.dimensions.width) * 430}
                    y={10 + (obstacle.y / roomMapping.dimensions.height) * 280}
                    width={(obstacle.width / roomMapping.dimensions.width) * 430}
                    height={(obstacle.height / roomMapping.dimensions.height) * 280}
                    fill="#d1d5db"
                    stroke="#9ca3af"
                  />
                ))}
                
                {/* Devices */}
                {devices.map(device => {
                  const x = 10 + ((device.coordinates.x + roomMapping.dimensions.width/2) / roomMapping.dimensions.width) * 430;
                  const y = 10 + ((device.coordinates.y + roomMapping.dimensions.height/2) / roomMapping.dimensions.height) * 280;
                  
                  return (
                    <g key={device.deviceId}>
                      {/* Signal range circle */}
                      <circle 
                        cx={x} 
                        cy={y} 
                        r={device.signalStrength / 5} 
                        fill={device.isActive ? "#3b82f6" : "#9ca3af"} 
                        fillOpacity="0.1"
                        stroke={device.isActive ? "#3b82f6" : "#9ca3af"}
                        strokeOpacity="0.3"
                      />
                      {/* Device position */}
                      <circle 
                        cx={x} 
                        cy={y} 
                        r="6" 
                        fill={device.isActive ? "#3b82f6" : "#9ca3af"}
                      />
                      {/* Device label */}
                      <text 
                        x={x} 
                        y={y - 12} 
                        textAnchor="middle" 
                        fontSize="10" 
                        fill="#374151"
                      >
                        {device.name.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}

        {/* Voice Integration */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h5 className="font-medium text-blue-900 mb-2 text-sm">Voice Commands for Device Mapping</h5>
          <div className="text-xs text-blue-700 space-y-1">
            <p>• "Hey Sticky, start device mapping" - Begin subsonic triangulation</p>
            <p>• "Hey Sticky, calibrate [device name]" - Calibrate specific device position</p>
            <p>• "Hey Sticky, find closest device" - Locate nearest device</p>
            <p>• "Hey Sticky, map room layout" - Full room acoustic mapping</p>
            <p>• "Hey Sticky, distance to [device]" - Get distance measurement</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}