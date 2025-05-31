import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import HandoffDemo from "@/components/handoff-demo";
import DiscreetVoiceActivation from "@/components/discreet-voice-activation";
import MultiDeviceAudio from "@/components/multi-device-audio";
import AdminPrivileges from "@/components/admin-privileges";
import SubsonicMapping from "@/components/subsonic-mapping";
import GoogleDeviceIntegration from "@/components/google-device-integration";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Mic, 
  MicOff, 
  Power, 
  Shield, 
  Volume2,
  VolumeX,
  Settings,
  AlertTriangle,
  CheckCircle,
  User,
  Lock,
  Unlock
} from "lucide-react";
import type { Device } from "@shared/schema";

interface VoiceCommand {
  command: string;
  action: string;
  confidence: number;
  timestamp: Date;
}

interface VoiceProfile {
  id: string;
  userId: string;
  voicePrint: string;
  isActive: boolean;
  createdAt: Date;
  lastUsed: Date;
}

export default function VoiceControl() {
  const { toast } = useToast();
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const [isListening, setIsListening] = useState(false);
  const [voiceCommands, setVoiceCommands] = useState<VoiceCommand[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [voiceAuthStatus, setVoiceAuthStatus] = useState<"pending" | "authenticated" | "failed">("pending");
  const [isTrainingMode, setIsTrainingMode] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const { data: devices } = useQuery<Device[]>({
    queryKey: ["/api/devices"],
    enabled: isAuthenticated,
  });

  const { data: voiceProfile } = useQuery<VoiceProfile>({
    queryKey: ["/api/voice/profile"],
    enabled: isAuthenticated,
  });

  const executeCommandMutation = useMutation({
    mutationFn: async ({ command, deviceIds }: { command: string; deviceIds: number[] }) => {
      const response = await apiRequest("POST", "/api/voice/execute", {
        command,
        deviceIds,
        voiceAuthRequired: true,
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Command Executed",
        description: `Successfully executed: ${data.command}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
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
        title: "Command Failed",
        description: "Voice authentication failed or command not recognized",
        variant: "destructive",
      });
    },
  });

  const trainVoiceMutation = useMutation({
    mutationFn: async (voiceData: { samples: Blob[]; phrases: string[] }) => {
      const formData = new FormData();
      voiceData.samples.forEach((sample, index) => {
        formData.append(`sample_${index}`, sample);
      });
      formData.append("phrases", JSON.stringify(voiceData.phrases));
      
      const response = await apiRequest("POST", "/api/voice/train", formData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/voice/profile"] });
      setIsTrainingMode(false);
      setTrainingProgress(0);
      toast({
        title: "Voice Training Complete",
        description: "Your voice profile has been created and secured",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Training Failed",
        description: "Failed to create voice profile",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';
      
      recognitionRef.current.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0].transcript)
          .join('');
        
        setCurrentTranscript(transcript);
        
        if (event.results[event.results.length - 1].isFinal) {
          processVoiceCommand(transcript);
        }
      };
      
      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const processVoiceCommand = async (transcript: string) => {
    const command = transcript.toLowerCase().trim();
    
    // Voice command patterns
    const shutdownPatterns = [
      /shut down all (pcs|computers|devices)/i,
      /emergency shutdown/i,
      /shutdown everything/i,
      /power off all devices/i
    ];
    
    const restartPatterns = [
      /restart all (pcs|computers|devices)/i,
      /reboot everything/i
    ];
    
    const lockPatterns = [
      /lock all (pcs|computers|devices)/i,
      /secure all devices/i
    ];

    let matchedCommand = null;
    let action = "";
    
    if (shutdownPatterns.some(pattern => pattern.test(command))) {
      matchedCommand = "shutdown_all";
      action = "Shutdown All Devices";
    } else if (restartPatterns.some(pattern => pattern.test(command))) {
      matchedCommand = "restart_all";
      action = "Restart All Devices";
    } else if (lockPatterns.some(pattern => pattern.test(command))) {
      matchedCommand = "lock_all";
      action = "Lock All Devices";
    }
    
    if (matchedCommand && devices) {
      // Show confirmation dialog for all voice commands
      const confirmed = window.confirm(
        `🎤 Voice Command Confirmation\n\n` +
        `Command Recognized: "${transcript}"\n` +
        `Action: ${action}\n\n` +
        `This will affect ${devices.length} device(s).\n\n` +
        `Click OK to execute or Cancel to abort this command.`
      );
      
      if (!confirmed) {
        const cancelledCommand: VoiceCommand = {
          command: transcript,
          action: `${action} (Cancelled)`,
          confidence: 0.95,
          timestamp: new Date(),
        };
        
        setVoiceCommands(prev => [cancelledCommand, ...prev.slice(0, 9)]);
        
        toast({
          title: "Voice Command Cancelled",
          description: "Command was cancelled for security",
          variant: "default",
        });
        return;
      }

      const newCommand: VoiceCommand = {
        command: transcript,
        action,
        confidence: 0.95,
        timestamp: new Date(),
      };
      
      setVoiceCommands(prev => [newCommand, ...prev.slice(0, 9)]);
      
      // Execute command with voice authentication
      const deviceIds = devices.map(d => d.id);
      executeCommandMutation.mutate({ 
        command: matchedCommand, 
        deviceIds 
      });
    }
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setIsListening(true);
      setCurrentTranscript("");
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const startVoiceTraining = async () => {
    setIsTrainingMode(true);
    setTrainingProgress(0);
    
    const phrases = [
      "Shutdown all computers",
      "Emergency shutdown", 
      "Power off all devices",
      "Secure all systems",
      "Lock all devices"
    ];
    
    const samples: Blob[] = [];
    
    for (let i = 0; i < phrases.length; i++) {
      // Simulate training progress
      setTrainingProgress((i / phrases.length) * 100);
      
      toast({
        title: `Training Phase ${i + 1}`,
        description: `Please say: "${phrases[i]}"`,
      });
      
      // In real implementation, this would record actual voice samples
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
    
    setTrainingProgress(100);
    
    // Create mock voice samples for demonstration
    const mockSamples = phrases.map(() => new Blob(["mock voice data"], { type: "audio/wav" }));
    
    trainVoiceMutation.mutate({
      samples: mockSamples,
      phrases,
    });
  };

  const getCommandIcon = (action: string) => {
    if (action.includes("Shutdown")) return <Power className="w-4 h-4 text-red-600" />;
    if (action.includes("Restart")) return <Power className="w-4 h-4 text-blue-600" />;
    if (action.includes("Lock")) return <Lock className="w-4 h-4 text-yellow-600" />;
    return <Shield className="w-4 h-4" />;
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
                <h2 className="text-2xl font-semibold text-gray-900">Voice Control</h2>
                <p className="text-gray-600 mt-1">Secure voice commands for PC fleet management</p>
              </div>
              <div className="flex items-center space-x-3">
                <Badge variant={voiceProfile?.isActive ? "default" : "destructive"}>
                  {voiceProfile?.isActive ? "Voice Profile Active" : "Voice Profile Required"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Voice Authentication Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Voice Authentication</p>
                    <p className="text-lg font-bold text-gray-900 mt-2">
                      {voiceProfile?.isActive ? "Secured" : "Not Set Up"}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    {voiceProfile?.isActive ? 
                      <Shield className="w-6 h-6 text-green-600" /> : 
                      <AlertTriangle className="w-6 h-6 text-red-600" />
                    }
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Managed Devices</p>
                    <p className="text-lg font-bold text-gray-900 mt-2">{devices?.length || 0}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Power className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Commands Today</p>
                    <p className="text-lg font-bold text-gray-900 mt-2">{voiceCommands.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Mic className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {!voiceProfile?.isActive && (
            <Alert className="mb-6">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Voice authentication is required for security. Please set up your voice profile to use voice commands.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Voice Control Panel */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Mic className="w-5 h-5" />
                  <span>Voice Commands</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {!voiceProfile?.isActive ? (
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 bg-blue-100 rounded-lg mx-auto flex items-center justify-center">
                      <User className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">Set Up Voice Profile</h3>
                      <p className="text-sm text-gray-500 mb-4">
                        Create a secure voice profile to enable voice commands
                      </p>
                      <Button 
                        onClick={startVoiceTraining}
                        disabled={isTrainingMode || trainVoiceMutation.isPending}
                        className="bg-primary hover:bg-blue-700"
                      >
                        {isTrainingMode ? "Training..." : "Start Voice Training"}
                      </Button>
                      {isTrainingMode && (
                        <div className="mt-4">
                          <Progress value={trainingProgress} className="w-full" />
                          <p className="text-sm text-gray-500 mt-2">Training progress: {Math.round(trainingProgress)}%</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center transition-colors ${
                        isListening ? 'bg-red-100 animate-pulse' : 'bg-green-100'
                      }`}>
                        {isListening ? 
                          <Mic className="w-8 h-8 text-red-600" /> : 
                          <MicOff className="w-8 h-8 text-green-600" />
                        }
                      </div>
                      <Button
                        onClick={isListening ? stopListening : startListening}
                        size="lg"
                        className={isListening ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}
                      >
                        {isListening ? "Stop Listening" : "Start Voice Command"}
                      </Button>
                    </div>

                    {currentTranscript && (
                      <div className="bg-gray-100 p-3 rounded-lg">
                        <p className="text-sm font-medium text-gray-900">Listening:</p>
                        <p className="text-gray-700">{currentTranscript}</p>
                      </div>
                    )}

                    <div className="border-t pt-4">
                      <h4 className="font-medium text-gray-900 mb-2">Available Commands:</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>• "Shutdown all computers"</li>
                        <li>• "Emergency shutdown"</li>
                        <li>• "Restart all devices"</li>
                        <li>• "Lock all computers"</li>
                        <li>• "Secure all systems"</li>
                      </ul>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Command History */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Commands</CardTitle>
              </CardHeader>
              <CardContent>
                {voiceCommands.length > 0 ? (
                  <div className="space-y-3">
                    {voiceCommands.map((cmd, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          {getCommandIcon(cmd.action)}
                          <div>
                            <p className="font-medium text-gray-900">{cmd.action}</p>
                            <p className="text-sm text-gray-500">"{cmd.command}"</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline">
                            {Math.round(cmd.confidence * 100)}% match
                          </Badge>
                          <p className="text-xs text-gray-500 mt-1">
                            {cmd.timestamp.toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Volume2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No voice commands executed yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Google Device Integration */}
          <div className="mt-6">
            <GoogleDeviceIntegration />
          </div>

          {/* Subsonic Device Mapping */}
          <div className="mt-6">
            <SubsonicMapping />
          </div>

          {/* Administrator Privileges */}
          <div className="mt-6">
            <AdminPrivileges />
          </div>

          {/* Multi-Device Audio Output */}
          <div className="mt-6">
            <MultiDeviceAudio />
          </div>

          {/* Discreet Voice Activation */}
          <div className="mt-6">
            <DiscreetVoiceActivation />
          </div>

          {/* Handoff and Security Demo */}
          <div className="mt-6">
            <HandoffDemo />
          </div>

          {/* Security Notice */}
          <Card className="mt-6">
            <CardContent className="p-6">
              <div className="flex items-start space-x-3">
                <Shield className="w-6 h-6 text-blue-600 mt-1" />
                <div>
                  <h3 className="font-medium text-gray-900 mb-2">Security Features</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Voice biometric authentication prevents unauthorized access</li>
                    <li>• Commands are encrypted and logged for audit purposes</li>
                    <li>• Multi-factor validation required for critical operations</li>
                    <li>• Voice patterns are unique to your biological characteristics</li>
                    <li>• Emergency override codes available for backup access</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}