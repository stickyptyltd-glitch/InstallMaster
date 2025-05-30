import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Mic, MicOff, Volume2, VolumeX, Shield, Power, RotateCcw, Lock } from "lucide-react";
import type { Device } from "@shared/schema";

interface VoiceCommand {
  command: string;
  action: string;
  confidence: number;
  timestamp: Date;
}

interface GlobalVoiceControlProps {
  isVisible: boolean;
  onToggle: () => void;
}

export default function GlobalVoiceControl({ isVisible, onToggle }: GlobalVoiceControlProps) {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  
  const [isListening, setIsListening] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [voiceCommands, setVoiceCommands] = useState<VoiceCommand[]>([]);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  const [voiceVolume, setVoiceVolume] = useState(0);
  const [isHandsFreeMode, setIsHandsFreeMode] = useState(false);
  const [wakePhraseEnabled, setWakePhraseEnabled] = useState(true);
  const [customCommands, setCustomCommands] = useState<string[]>([]);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const { data: devices } = useQuery<Device[]>({
    queryKey: ["/api/devices"],
    enabled: isAuthenticated,
  });

  const executeCommandMutation = useMutation({
    mutationFn: async ({ command, deviceIds }: { command: string; deviceIds: number[] }) => {
      const response = await apiRequest("POST", "/api/voice/execute", { command, deviceIds });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      toast({
        title: "Voice Command Executed",
        description: data.message || "Command completed successfully",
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
        title: "Voice Command Failed",
        description: error.message || "Failed to execute voice command",
        variant: "destructive",
      });
    },
  });

  // Audio visualization and voice volume monitoring
  useEffect(() => {
    if (!isAuthenticated || !isVoiceEnabled) return;

    const setupAudioContext = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioContextRef.current = new AudioContext();
        const source = audioContextRef.current.createMediaStreamSource(stream);
        analyserRef.current = audioContextRef.current.createAnalyser();
        
        analyserRef.current.fftSize = 256;
        source.connect(analyserRef.current);

        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        
        const updateVolume = () => {
          if (analyserRef.current && isListening) {
            analyserRef.current.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            setVoiceVolume(average / 255);
            requestAnimationFrame(updateVolume);
          }
        };
        
        updateVolume();
      } catch (error) {
        console.warn('Audio context setup failed:', error);
      }
    };

    if (isListening) {
      setupAudioContext();
    }

    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [isListening, isAuthenticated, isVoiceEnabled]);

  // Set up speech recognition with enhanced features
  useEffect(() => {
    if (!isAuthenticated || !isVoiceEnabled) return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = isHandsFreeMode;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';
      recognitionRef.current.maxAlternatives = 3;

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
          } else {
            interimTranscript += result[0].transcript;
          }
        }
        
        setCurrentTranscript(interimTranscript || finalTranscript);
        
        if (finalTranscript) {
          processVoiceCommand(finalTranscript);
        }
      };

      recognitionRef.current.onstart = () => {
        setIsListening(true);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        
        if (event.error === 'not-allowed') {
          toast({
            title: "Microphone Access Denied",
            description: "Please allow microphone access for voice commands",
            variant: "destructive",
          });
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        if (isHandsFreeMode && isVoiceEnabled) {
          // Restart in hands-free mode
          setTimeout(() => {
            if (recognitionRef.current && isHandsFreeMode) {
              recognitionRef.current.start();
            }
          }, 1000);
        }
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [isAuthenticated, isVoiceEnabled, isHandsFreeMode]);

  // Global hotkey listener for voice activation
  useEffect(() => {
    if (!isAuthenticated || !isVoiceEnabled) return;

    const handleKeyPress = (event: KeyboardEvent) => {
      // Ctrl + Shift + V to activate voice control
      if (event.ctrlKey && event.shiftKey && event.key === 'V') {
        event.preventDefault();
        if (!isListening) {
          startListening();
        } else {
          stopListening();
        }
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [isAuthenticated, isVoiceEnabled, isListening]);

  const processVoiceCommand = async (transcript: string) => {
    let command = transcript.toLowerCase().trim();
    
    // Voice command patterns
    const shutdownPatterns = [
      /shut down all (pcs|computers|devices)/i,
      /emergency shutdown/i,
      /shutdown everything/i,
      /power off all devices/i
    ];
    
    const restartPatterns = [
      /restart all (pcs|computers|devices)/i,
      /reboot everything/i,
      /restart all systems/i
    ];
    
    const lockPatterns = [
      /lock all (pcs|computers|devices)/i,
      /secure all devices/i,
      /lock everything/i
    ];

    const statusPatterns = [
      /check device status/i,
      /show device status/i,
      /status report/i
    ];

    const emergencyPatterns = [
      /emergency protocol/i,
      /red alert/i,
      /security breach/i
    ];

    const customPatterns = [
      /run custom command/i,
      /execute macro/i,
      /deploy configuration/i
    ];

    const timeBasedPatterns = [
      /schedule shutdown in (\d+) (minutes?|hours?)/i,
      /delay restart (\d+) (minutes?|hours?)/i
    ];

    // Wake phrase detection
    const wakePhrases = [
      /hey computer/i,
      /computer listen/i,
      /voice control activate/i
    ];

    let matchedCommand = null;
    let action = "";
    let scheduledTime = null;
    
    // Check for wake phrase first if enabled
    if (wakePhraseEnabled && !isHandsFreeMode) {
      if (!wakePhrases.some(phrase => phrase.test(command))) {
        return; // Ignore commands without wake phrase
      }
      // Remove wake phrase from command
      wakePhrases.forEach(phrase => {
        command = command.replace(phrase, '').trim();
      });
    }
    
    if (shutdownPatterns.some(pattern => pattern.test(command))) {
      matchedCommand = "shutdown_all";
      action = "Shutdown All Devices";
    } else if (restartPatterns.some(pattern => pattern.test(command))) {
      matchedCommand = "restart_all";
      action = "Restart All Devices";
    } else if (lockPatterns.some(pattern => pattern.test(command))) {
      matchedCommand = "lock_all";
      action = "Lock All Devices";
    } else if (statusPatterns.some(pattern => pattern.test(command))) {
      matchedCommand = "status_check";
      action = "Check Device Status";
    } else if (emergencyPatterns.some(pattern => pattern.test(command))) {
      matchedCommand = "emergency_protocol";
      action = "Emergency Security Protocol";
    } else if (customPatterns.some(pattern => pattern.test(command))) {
      matchedCommand = "custom_command";
      action = "Execute Custom Command";
    } else if (timeBasedPatterns.some(pattern => pattern.test(command))) {
      const timeMatch = command.match(/(\d+) (minutes?|hours?)/);
      if (timeMatch) {
        const [, time, unit] = timeMatch;
        scheduledTime = unit.startsWith('hour') ? parseInt(time) * 60 : parseInt(time);
        matchedCommand = command.includes('shutdown') ? "scheduled_shutdown" : "scheduled_restart";
        action = `Scheduled ${command.includes('shutdown') ? 'Shutdown' : 'Restart'} in ${time} ${unit}`;
      }
    }
    
    if (matchedCommand && devices) {
      // Always require confirmation for all voice commands
      const confirmed = window.confirm(
        `🎤 Voice Command Confirmation Required\n\n` +
        `Command: "${transcript}"\n` +
        `Action: ${action}\n` +
        `Devices: ${devices.length} device(s) will be affected\n\n` +
        `For security, all voice commands require confirmation.\n` +
        `Click OK to execute or Cancel to abort.`
      );
      
      if (!confirmed) {
        const cancelledCommand: VoiceCommand = {
          command: transcript,
          action: `${action} (User Cancelled)`,
          confidence: 0.95,
          timestamp: new Date(),
        };
        
        setVoiceCommands(prev => [cancelledCommand, ...prev.slice(0, 4)]);
        
        toast({
          title: "Voice Command Cancelled",
          description: "Command cancelled for security",
          variant: "default",
        });
        return;
      }

      // Second confirmation for critical operations
      if (matchedCommand === "shutdown_all") {
        const criticalConfirmed = window.confirm(
          `⚠️ CRITICAL ACTION CONFIRMATION\n\n` +
          `You are about to SHUTDOWN ALL DEVICES.\n` +
          `This will power off all your computers immediately.\n\n` +
          `Are you absolutely sure you want to proceed?\n` +
          `This action cannot be undone remotely.`
        );
        
        if (!criticalConfirmed) {
          toast({
            title: "Critical Action Cancelled",
            description: "Shutdown command cancelled for safety",
            variant: "default",
          });
          return;
        }
      }

      const newCommand: VoiceCommand = {
        command: transcript,
        action,
        confidence: 0.95,
        timestamp: new Date(),
      };
      
      setVoiceCommands(prev => [newCommand, ...prev.slice(0, 4)]);
      
      // Execute command
      const deviceIds = devices.map(d => d.id);
      executeCommandMutation.mutate({ 
        command: matchedCommand, 
        deviceIds 
      });
    } else {
      // Unknown command
      const unknownCommand: VoiceCommand = {
        command: transcript,
        action: "Unknown Command",
        confidence: 0.5,
        timestamp: new Date(),
      };
      
      setVoiceCommands(prev => [unknownCommand, ...prev.slice(0, 4)]);
      
      toast({
        title: "Command Not Recognized",
        description: "Try saying 'shutdown all computers' or 'lock all devices'",
        variant: "default",
      });
    }
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening && isVoiceEnabled) {
      setIsListening(true);
      setCurrentTranscript("");
      recognitionRef.current.start();
      
      toast({
        title: "Voice Control Active",
        description: "Listening for voice commands...",
      });
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const toggleVoiceControl = () => {
    setIsVoiceEnabled(!isVoiceEnabled);
    if (isListening) {
      stopListening();
    }
    
    toast({
      title: isVoiceEnabled ? "Voice Control Disabled" : "Voice Control Enabled",
      description: isVoiceEnabled ? "Voice commands are now disabled" : "Voice commands are now active",
    });
  };

  const getCommandIcon = (action: string) => {
    if (action.includes("Shutdown")) return <Power className="w-3 h-3 text-red-600" />;
    if (action.includes("Restart")) return <RotateCcw className="w-3 h-3 text-blue-600" />;
    if (action.includes("Lock")) return <Lock className="w-3 h-3 text-yellow-600" />;
    return <Shield className="w-3 h-3 text-gray-600" />;
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      {/* Floating Voice Control Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <div className="flex flex-col items-end space-y-2">
          {isListening && (
            <Card className="animate-pulse border-primary shadow-lg">
              <CardContent className="p-3">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-primary">Listening...</span>
                </div>
                {currentTranscript && (
                  <p className="text-xs text-gray-600 mt-1 max-w-48 truncate">
                    "{currentTranscript}"
                  </p>
                )}
              </CardContent>
            </Card>
          )}
          
          <div className="flex space-x-2">
            <Button
              size="sm"
              variant={isVoiceEnabled ? "default" : "outline"}
              onClick={toggleVoiceControl}
              className="shadow-lg"
            >
              {isVoiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </Button>
            
            <Button
              size="lg"
              variant={isListening ? "destructive" : "default"}
              onClick={isListening ? stopListening : startListening}
              disabled={!isVoiceEnabled}
              className="rounded-full w-12 h-12 shadow-lg"
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </Button>
          </div>
          
          <div className="text-xs text-center text-gray-500 max-w-32">
            Press Ctrl+Shift+V to activate
          </div>
        </div>
      </div>

      {/* Voice Command History Dialog */}
      <Dialog open={isVisible} onOpenChange={onToggle}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Mic className="w-5 h-5" />
              <span>Voice Command History</span>
              <Badge variant={isVoiceEnabled ? "default" : "secondary"}>
                {isVoiceEnabled ? "Active" : "Disabled"}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="bg-blue-50 p-3 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Available Commands</h4>
              <div className="text-sm text-blue-700 space-y-1">
                <p>• "Shutdown all computers" - Powers off all devices</p>
                <p>• "Restart all devices" - Reboots all systems</p>
                <p>• "Lock all devices" - Secures all computers</p>
                <p>• "Check device status" - Shows system status</p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Recent Commands</h4>
              {voiceCommands.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {voiceCommands.map((cmd, index) => (
                    <div key={index} className="flex items-start space-x-3 p-2 bg-gray-50 rounded">
                      {getCommandIcon(cmd.action)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          "{cmd.command}"
                        </p>
                        <p className="text-xs text-gray-600">
                          {cmd.action} • {cmd.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                      <Badge variant={cmd.action.includes("Cancelled") ? "destructive" : "default"} className="text-xs">
                        {Math.round(cmd.confidence * 100)}%
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">
                  No voice commands yet. Try saying "shutdown all computers"
                </p>
              )}
            </div>

            <div className="bg-yellow-50 p-3 rounded-lg">
              <div className="flex items-start space-x-2">
                <Shield className="w-4 h-4 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-yellow-900">Security Notice</h4>
                  <p className="text-sm text-yellow-700">
                    All voice commands require confirmation for security. Critical actions like shutdown require double confirmation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}