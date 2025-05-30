import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  Smartphone, 
  Monitor, 
  Tablet, 
  Mic, 
  Shield, 
  Activity, 
  Signal, 
  Lock,
  Unlock,
  CheckCircle,
  XCircle,
  ArrowRight
} from "lucide-react";

interface HandoffEvent {
  id: string;
  fromDevice: string;
  toDevice: string;
  reason: string;
  timestamp: Date;
  signalStrength: number;
  authSuccess: boolean;
}

interface SecurityEvent {
  id: string;
  deviceId: string;
  eventType: 'auth_success' | 'auth_failure' | 'voice_detected' | 'handoff_initiated';
  confidence: number;
  timestamp: Date;
  details: string;
}

export default function HandoffDemo() {
  const [isActive, setIsActive] = useState(false);
  const [handoffEvents, setHandoffEvents] = useState<HandoffEvent[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [currentDevice, setCurrentDevice] = useState("laptop-main");
  const [securityLevel, setSecurityLevel] = useState<'low' | 'medium' | 'high'>('high');
  const [biometricThreshold, setBiometricThreshold] = useState(85);

  const devices = [
    { id: "laptop-main", name: "MacBook Pro", type: "computer", signal: 95, processing: true, location: "Desk" },
    { id: "phone-primary", name: "iPhone 15", type: "phone", signal: 78, processing: false, location: "Nearby" },
    { id: "tablet-living", name: "iPad Air", type: "tablet", signal: 62, processing: true, location: "Living Room" },
    { id: "desktop-gaming", name: "Gaming PC", type: "computer", signal: 85, processing: true, location: "Office" }
  ];

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case "phone": return <Smartphone className="w-4 h-4" />;
      case "tablet": return <Tablet className="w-4 h-4" />;
      default: return <Monitor className="w-4 h-4" />;
    }
  };

  const simulateVoiceCommand = () => {
    // Simulate voice detection
    const voiceEvent: SecurityEvent = {
      id: Math.random().toString(36),
      deviceId: currentDevice,
      eventType: 'voice_detected',
      confidence: Math.random() * 0.3 + 0.7, // 70-100%
      timestamp: new Date(),
      details: `"Hey Sticky" detected`
    };
    
    setSecurityEvents(prev => [voiceEvent, ...prev.slice(0, 9)]);

    // Simulate biometric authentication
    setTimeout(() => {
      const authConfidence = Math.random() * 0.4 + 0.6; // 60-100%
      const requiredThreshold = securityLevel === 'high' ? 0.85 : securityLevel === 'medium' ? 0.75 : 0.65;
      const authSuccess = authConfidence >= requiredThreshold;
      
      const authEvent: SecurityEvent = {
        id: Math.random().toString(36),
        deviceId: currentDevice,
        eventType: authSuccess ? 'auth_success' : 'auth_failure',
        confidence: authConfidence,
        timestamp: new Date(),
        details: `Voice biometrics: ${Math.round(authConfidence * 100)}% confidence`
      };
      
      setSecurityEvents(prev => [authEvent, ...prev.slice(0, 9)]);

      if (authSuccess) {
        // Simulate device handoff decision
        setTimeout(() => {
          const availableDevices = devices.filter(d => d.processing && d.id !== currentDevice);
          if (availableDevices.length > 0) {
            // Select best device based on signal strength and processing capability
            const bestDevice = availableDevices.sort((a, b) => b.signal - a.signal)[0];
            
            if (bestDevice.signal > devices.find(d => d.id === currentDevice)?.signal! + 10) {
              const handoffEvent: HandoffEvent = {
                id: Math.random().toString(36),
                fromDevice: currentDevice,
                toDevice: bestDevice.id,
                reason: `Better signal strength (${bestDevice.signal}% vs ${devices.find(d => d.id === currentDevice)?.signal}%)`,
                timestamp: new Date(),
                signalStrength: bestDevice.signal,
                authSuccess: true
              };
              
              setHandoffEvents(prev => [handoffEvent, ...prev.slice(0, 9)]);
              setCurrentDevice(bestDevice.id);
              
              const handoffSecurityEvent: SecurityEvent = {
                id: Math.random().toString(36),
                deviceId: bestDevice.id,
                eventType: 'handoff_initiated',
                confidence: 1.0,
                timestamp: new Date(),
                details: `Command processing transferred from ${currentDevice}`
              };
              
              setSecurityEvents(prev => [handoffSecurityEvent, ...prev.slice(0, 9)]);
            }
          }
        }, 1000);
      }
    }, 500);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.85) return "text-green-600";
    if (confidence >= 0.75) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="w-5 h-5 mr-2" />
            Sticky Voice Network Demo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Demo Controls */}
          <div className="flex items-center space-x-4">
            <Button 
              onClick={simulateVoiceCommand}
              variant="default"
              className="flex items-center"
            >
              <Mic className="w-4 h-4 mr-2" />
              Simulate "Hey Sticky"
            </Button>
            
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium">Security Level:</label>
              <select 
                value={securityLevel} 
                onChange={(e) => setSecurityLevel(e.target.value as any)}
                className="px-2 py-1 border rounded text-sm"
              >
                <option value="low">Low (65%)</option>
                <option value="medium">Medium (75%)</option>
                <option value="high">High (85%)</option>
              </select>
            </div>
          </div>

          <Separator />

          {/* Current Device Status */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-semibold text-blue-900 mb-2">Currently Processing Device</h4>
            <div className="flex items-center space-x-3">
              {getDeviceIcon(devices.find(d => d.id === currentDevice)?.type || "computer")}
              <div>
                <p className="font-medium">{devices.find(d => d.id === currentDevice)?.name}</p>
                <p className="text-sm text-gray-600">
                  Signal: {devices.find(d => d.id === currentDevice)?.signal}% • 
                  Location: {devices.find(d => d.id === currentDevice)?.location}
                </p>
              </div>
            </div>
          </div>

          {/* Device Network */}
          <div>
            <h4 className="font-semibold mb-3">Available Devices</h4>
            <div className="grid grid-cols-2 gap-3">
              {devices.map(device => (
                <div 
                  key={device.id}
                  className={`p-3 border rounded-lg ${device.id === currentDevice ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      {getDeviceIcon(device.type)}
                      <span className="text-sm font-medium">{device.name}</span>
                    </div>
                    {device.id === currentDevice && (
                      <Badge variant="default" className="text-xs">Active</Badge>
                    )}
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span>Signal</span>
                      <span>{device.signal}%</span>
                    </div>
                    <Progress value={device.signal} className="h-1" />
                    
                    <div className="flex items-center justify-between text-xs">
                      <span>Processing</span>
                      {device.processing ? (
                        <CheckCircle className="w-3 h-3 text-green-600" />
                      ) : (
                        <XCircle className="w-3 h-3 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Events */}
          <div className="grid grid-cols-2 gap-4">
            {/* Handoff Events */}
            <div>
              <h4 className="font-semibold mb-3 flex items-center">
                <ArrowRight className="w-4 h-4 mr-2" />
                Device Handoffs
              </h4>
              {handoffEvents.length > 0 ? (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {handoffEvents.map(event => (
                    <div key={event.id} className="bg-green-50 p-2 rounded border">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {devices.find(d => d.id === event.fromDevice)?.name} → {devices.find(d => d.id === event.toDevice)?.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {event.timestamp.toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-xs text-green-700 mt-1">{event.reason}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No handoffs yet</p>
              )}
            </div>

            {/* Security Events */}
            <div>
              <h4 className="font-semibold mb-3 flex items-center">
                <Shield className="w-4 h-4 mr-2" />
                Security Events
              </h4>
              {securityEvents.length > 0 ? (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {securityEvents.map(event => (
                    <div key={event.id} className="bg-gray-50 p-2 rounded border">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center space-x-2">
                          {event.eventType === 'auth_success' && <CheckCircle className="w-3 h-3 text-green-600" />}
                          {event.eventType === 'auth_failure' && <XCircle className="w-3 h-3 text-red-600" />}
                          {event.eventType === 'voice_detected' && <Mic className="w-3 h-3 text-blue-600" />}
                          {event.eventType === 'handoff_initiated' && <ArrowRight className="w-3 h-3 text-purple-600" />}
                          <span className="text-xs">{event.eventType.replace('_', ' ')}</span>
                        </div>
                        <span className={`text-xs font-medium ${getConfidenceColor(event.confidence)}`}>
                          {Math.round(event.confidence * 100)}%
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">{event.details}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No security events yet</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}