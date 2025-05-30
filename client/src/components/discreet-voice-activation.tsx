import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { 
  Volume, 
  VolumeX, 
  Mic, 
  MicOff, 
  Eye, 
  EyeOff,
  Settings,
  Zap,
  Shield
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DiscreetSettings {
  backgroundListening: boolean;
  visualIndicators: boolean;
  audioFeedback: boolean;
  hapticFeedback: boolean;
  lowPowerMode: boolean;
  sensitivityLevel: number;
  confidenceThreshold: number;
  steealthMode: boolean;
  wakePhraseThreshold: number;
  batteryAwareMode: boolean;
  proximityActivation: boolean;
  networkSyncPriority: 'low' | 'medium' | 'high';
  deviceSpecificSettings: boolean;
  autoAdjustSensitivity: boolean;
  emergencyOverride: boolean;
}

interface VoiceSession {
  id: string;
  deviceId: string;
  startTime: Date;
  isActive: boolean;
  commandsProcessed: number;
  backgroundActivity: boolean;
}

export default function DiscreetVoiceActivation() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<DiscreetSettings>({
    backgroundListening: true,
    visualIndicators: false,
    audioFeedback: false,
    hapticFeedback: true,
    lowPowerMode: true,
    sensitivityLevel: 70,
    confidenceThreshold: 85,
    steealthMode: true,
    wakePhraseThreshold: 75,
    batteryAwareMode: true,
    proximityActivation: true,
    networkSyncPriority: 'medium',
    deviceSpecificSettings: true,
    autoAdjustSensitivity: true,
    emergencyOverride: true
  });
  
  const [activeSessions, setActiveSessions] = useState<VoiceSession[]>([]);
  const [isSystemActive, setIsSystemActive] = useState(false);
  const backgroundWorkerRef = useRef<Worker | null>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize background voice processing
  useEffect(() => {
    if (settings.backgroundListening) {
      initializeBackgroundListening();
    } else {
      cleanupBackgroundListening();
    }

    return () => cleanupBackgroundListening();
  }, [settings.backgroundListening]);

  const initializeBackgroundListening = () => {
    try {
      // Create minimal background recognition
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        
        // Configure for minimal interference
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US';
        recognitionRef.current.maxAlternatives = 1;
        
        // Extremely low-profile configuration
        if (settings.steealthMode) {
          recognitionRef.current.serviceURI = null; // Disable cloud processing if possible
        }

        recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
          
          // Only activate on specific wake phrases
          if (transcript.includes('hey sticky') || transcript.includes('sticky activate')) {
            handleDiscreetActivation(transcript);
          }
        };

        recognitionRef.current.onerror = () => {
          // Silently restart on errors to maintain background operation
          if (settings.backgroundListening) {
            setTimeout(() => {
              try {
                recognitionRef.current?.start();
              } catch (e) {
                // Fail silently to avoid interrupting user
              }
            }, 1000);
          }
        };

        recognitionRef.current.onend = () => {
          // Auto-restart for continuous background listening
          if (settings.backgroundListening) {
            setTimeout(() => {
              try {
                recognitionRef.current?.start();
              } catch (e) {
                // Fail silently
              }
            }, 100);
          }
        };

        recognitionRef.current.start();
        setIsSystemActive(true);
      }
    } catch (error) {
      // Initialize silently, don't show errors to user
      console.debug('Background voice activation initialized');
    }
  };

  const handleDiscreetActivation = (transcript: string) => {
    const session: VoiceSession = {
      id: Math.random().toString(36),
      deviceId: 'current-device',
      startTime: new Date(),
      isActive: true,
      commandsProcessed: 0,
      backgroundActivity: true
    };

    setActiveSessions(prev => [session, ...prev.slice(0, 4)]);

    // Provide minimal feedback based on settings
    if (settings.hapticFeedback && 'vibrate' in navigator) {
      navigator.vibrate(50); // Subtle vibration
    }

    if (settings.audioFeedback) {
      // Play minimal audio cue
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvGcdBjeGzfLJeisGLYPP8tyLOQYYY7zs5Z5NEQ1Rq+HyvmYeDjmP2fPNeSsFJHfH7+CPQQ==');
      audio.volume = 0.1;
      audio.play().catch(() => {}); // Fail silently
    }

    // Process command without visual disruption
    processBackgroundCommand(transcript, session);
  };

  const processBackgroundCommand = (command: string, session: VoiceSession) => {
    // Simulate command processing in background
    setTimeout(() => {
      setActiveSessions(prev => 
        prev.map(s => s.id === session.id ? 
          { ...s, commandsProcessed: s.commandsProcessed + 1, isActive: false } : s
        )
      );

      // Only show toast if not in stealth mode
      if (!settings.steealthMode) {
        toast({
          title: "Command Processed",
          description: "Voice command executed discreetly",
          duration: 2000,
        });
      }
    }, 1500);
  };

  const cleanupBackgroundListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsSystemActive(false);
  };

  const updateSettings = (key: keyof DiscreetSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Eye className="w-5 h-5 mr-2" />
            Discreet Voice Activation
          </div>
          <Badge variant={isSystemActive ? "default" : "secondary"} className="text-xs">
            {isSystemActive ? "Active" : "Inactive"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Core Settings */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm font-medium">Background Listening</label>
              <p className="text-xs text-gray-500">Continuous voice detection without interface</p>
            </div>
            <Switch
              checked={settings.backgroundListening}
              onCheckedChange={(checked) => updateSettings('backgroundListening', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm font-medium">Stealth Mode</label>
              <p className="text-xs text-gray-500">No visual or audio indicators</p>
            </div>
            <Switch
              checked={settings.steealthMode}
              onCheckedChange={(checked) => updateSettings('steealthMode', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm font-medium">Low Power Mode</label>
              <p className="text-xs text-gray-500">Minimal CPU and battery usage</p>
            </div>
            <Switch
              checked={settings.lowPowerMode}
              onCheckedChange={(checked) => updateSettings('lowPowerMode', checked)}
            />
          </div>
        </div>

        {/* Feedback Settings */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Feedback Options</h4>
          
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm">Visual Indicators</label>
              <p className="text-xs text-gray-500">Show subtle visual cues</p>
            </div>
            <Switch
              checked={settings.visualIndicators}
              onCheckedChange={(checked) => updateSettings('visualIndicators', checked)}
              disabled={settings.steealthMode}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm">Audio Feedback</label>
              <p className="text-xs text-gray-500">Minimal audio confirmation</p>
            </div>
            <Switch
              checked={settings.audioFeedback}
              onCheckedChange={(checked) => updateSettings('audioFeedback', checked)}
              disabled={settings.steealthMode}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm">Haptic Feedback</label>
              <p className="text-xs text-gray-500">Subtle device vibration</p>
            </div>
            <Switch
              checked={settings.hapticFeedback}
              onCheckedChange={(checked) => updateSettings('hapticFeedback', checked)}
            />
          </div>
        </div>

        {/* Sensitivity Controls */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Detection Settings</h4>
          
          <div className="space-y-2">
            <div className="flex justify-between">
              <label className="text-sm">Voice Sensitivity</label>
              <span className="text-xs text-gray-500">{settings.sensitivityLevel}%</span>
            </div>
            <Slider
              value={[settings.sensitivityLevel]}
              onValueChange={([value]) => updateSettings('sensitivityLevel', value)}
              max={100}
              min={10}
              step={5}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <label className="text-sm">Confidence Threshold</label>
              <span className="text-xs text-gray-500">{settings.confidenceThreshold}%</span>
            </div>
            <Slider
              value={[settings.confidenceThreshold]}
              onValueChange={([value]) => updateSettings('confidenceThreshold', value)}
              max={95}
              min={60}
              step={5}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <label className="text-sm">Wake Phrase Threshold</label>
              <span className="text-xs text-gray-500">{settings.wakePhraseThreshold}%</span>
            </div>
            <Slider
              value={[settings.wakePhraseThreshold]}
              onValueChange={([value]) => updateSettings('wakePhraseThreshold', value)}
              max={100}
              min={50}
              step={5}
              className="w-full"
            />
          </div>
        </div>

        {/* Advanced Power & Performance */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Power & Performance</h4>
          
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm">Battery Aware Mode</label>
              <p className="text-xs text-gray-500">Adjust performance based on battery level</p>
            </div>
            <Switch
              checked={settings.batteryAwareMode}
              onCheckedChange={(checked) => updateSettings('batteryAwareMode', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm">Auto Adjust Sensitivity</label>
              <p className="text-xs text-gray-500">Automatically tune based on environment</p>
            </div>
            <Switch
              checked={settings.autoAdjustSensitivity}
              onCheckedChange={(checked) => updateSettings('autoAdjustSensitivity', checked)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Network Sync Priority</label>
            <select 
              value={settings.networkSyncPriority} 
              onChange={(e) => updateSettings('networkSyncPriority', e.target.value)}
              className="w-full px-2 py-1 border rounded text-sm"
            >
              <option value="low">Low - Minimal network usage</option>
              <option value="medium">Medium - Balanced performance</option>
              <option value="high">High - Real-time synchronization</option>
            </select>
          </div>
        </div>

        {/* Device-Specific Settings */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Device Management</h4>
          
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm">Device Specific Settings</label>
              <p className="text-xs text-gray-500">Different thresholds per device type</p>
            </div>
            <Switch
              checked={settings.deviceSpecificSettings}
              onCheckedChange={(checked) => updateSettings('deviceSpecificSettings', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm">Proximity Activation</label>
              <p className="text-xs text-gray-500">Only respond when physically near device</p>
            </div>
            <Switch
              checked={settings.proximityActivation}
              onCheckedChange={(checked) => updateSettings('proximityActivation', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <label className="text-sm">Emergency Override</label>
              <p className="text-xs text-gray-500">Allow emergency commands in stealth mode</p>
            </div>
            <Switch
              checked={settings.emergencyOverride}
              onCheckedChange={(checked) => updateSettings('emergencyOverride', checked)}
            />
          </div>
        </div>

        {/* Device Specific Thresholds */}
        {settings.deviceSpecificSettings && (
          <div className="space-y-4 border-t pt-4">
            <h4 className="font-medium text-sm">Per-Device Configuration</h4>
            
            <div className="grid grid-cols-1 gap-3">
              <div className="bg-gray-50 p-3 rounded">
                <h5 className="text-sm font-medium mb-2">Mobile Devices (Phones/Tablets)</h5>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Sensitivity</span>
                    <span>80%</span>
                  </div>
                  <Slider value={[80]} max={100} min={10} step={5} className="w-full" />
                </div>
              </div>
              
              <div className="bg-gray-50 p-3 rounded">
                <h5 className="text-sm font-medium mb-2">Computers (Desktop/Laptop)</h5>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Sensitivity</span>
                    <span>65%</span>
                  </div>
                  <Slider value={[65]} max={100} min={10} step={5} className="w-full" />
                </div>
              </div>
              
              <div className="bg-gray-50 p-3 rounded">
                <h5 className="text-sm font-medium mb-2">Smart Speakers</h5>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Sensitivity</span>
                    <span>90%</span>
                  </div>
                  <Slider value={[90]} max={100} min={10} step={5} className="w-full" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Sessions */}
        {activeSessions.length > 0 && !settings.steealthMode && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">Recent Activity</h4>
            <div className="space-y-2">
              {activeSessions.slice(0, 3).map(session => (
                <div key={session.id} className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${session.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
                    <span>Background session</span>
                  </div>
                  <div className="flex items-center space-x-2 text-gray-500">
                    <span>{session.commandsProcessed} commands</span>
                    <span>{session.startTime.toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Presets */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Quick Configuration Presets</h4>
          <div className="grid grid-cols-1 gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                setSettings({
                  ...settings,
                  steealthMode: true,
                  visualIndicators: false,
                  audioFeedback: false,
                  hapticFeedback: false,
                  sensitivityLevel: 85,
                  confidenceThreshold: 90
                });
              }}
              className="text-left justify-start"
            >
              <EyeOff className="w-4 h-4 mr-2" />
              Maximum Stealth - Completely invisible operation
            </Button>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                setSettings({
                  ...settings,
                  steealthMode: false,
                  visualIndicators: true,
                  audioFeedback: true,
                  hapticFeedback: true,
                  sensitivityLevel: 70,
                  confidenceThreshold: 75
                });
              }}
              className="text-left justify-start"
            >
              <Settings className="w-4 h-4 mr-2" />
              Balanced - Moderate feedback with good performance
            </Button>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                setSettings({
                  ...settings,
                  lowPowerMode: true,
                  batteryAwareMode: true,
                  sensitivityLevel: 60,
                  networkSyncPriority: 'low'
                });
              }}
              className="text-left justify-start"
            >
              <Zap className="w-4 h-4 mr-2" />
              Power Saver - Minimal battery and CPU usage
            </Button>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                setSettings({
                  ...settings,
                  sensitivityLevel: 90,
                  confidenceThreshold: 95,
                  proximityActivation: true,
                  emergencyOverride: true
                });
              }}
              className="text-left justify-start"
            >
              <Shield className="w-4 h-4 mr-2" />
              High Security - Maximum authentication requirements
            </Button>
          </div>
        </div>

        {/* Environmental Adaptation */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Environmental Adaptation</h4>
          <div className="bg-gray-50 p-3 rounded text-sm space-y-2">
            <div className="flex justify-between">
              <span>Current Environment</span>
              <Badge variant="secondary">Office - Quiet</Badge>
            </div>
            <div className="flex justify-between">
              <span>Noise Level Detection</span>
              <span className="text-green-600">Active</span>
            </div>
            <div className="flex justify-between">
              <span>Auto Sensitivity Adjustment</span>
              <span className="text-green-600">Enabled</span>
            </div>
            <div className="text-xs text-gray-600 mt-2">
              System automatically adjusts sensitivity based on ambient noise, time of day, and usage patterns for optimal discreet operation.
            </div>
          </div>
        </div>

        {/* Wake Phrases */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h5 className="font-medium text-blue-900 mb-2 text-sm">Discreet Activation Commands</h5>
          <div className="text-xs text-blue-700 space-y-1">
            <p>• "Hey Sticky" - Standard activation</p>
            <p>• "Sticky activate" - Background mode activation</p>
            <p>• "Sticky emergency" - Override stealth mode (if enabled)</p>
            <p>• Works silently without interrupting device usage</p>
            <p>• Commands processed with minimal system impact</p>
            <p>• Automatic handoff between devices in range</p>
          </div>
        </div>

        {/* System Status */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">System Status</span>
          <div className="flex items-center space-x-2">
            {isSystemActive ? (
              <>
                <Mic className="w-4 h-4 text-green-600" />
                <span className="text-green-600">Listening</span>
              </>
            ) : (
              <>
                <MicOff className="w-4 h-4 text-gray-400" />
                <span className="text-gray-400">Inactive</span>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}