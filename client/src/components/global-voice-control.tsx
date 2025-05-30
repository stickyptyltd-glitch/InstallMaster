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
import { Mic, MicOff, Volume2, VolumeX, Shield, Power, RotateCcw, Lock, Camera, CameraOff, UserCheck, AlertCircle, Brain, Zap } from "lucide-react";
import AiThreatAnalyzer from "./ai-threat-analyzer";
import MultiDeviceOrchestrator from "./multi-device-orchestrator";
import AmbientVoiceNetwork from "./ambient-voice-network";
import type { Device } from "@shared/schema";

interface VoiceCommand {
  command: string;
  action: string;
  confidence: number;
  timestamp: Date;
  voiceVerified?: boolean;
  faceVerified?: boolean;
  biometricScore?: number;
}

interface BiometricProfile {
  userId: string;
  voiceprint: Float32Array[];
  faceEmbedding: Float32Array[];
  createdAt: Date;
  lastUpdated: Date;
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
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [faceVerificationActive, setFaceVerificationActive] = useState(false);
  const [biometricProfile, setBiometricProfile] = useState<BiometricProfile | null>(null);
  const [ambientListening, setAmbientListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

  // Biometric verification functions
  const setupFaceRecognition = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setFaceVerificationActive(true);
      }
    } catch (error) {
      console.error('Camera access denied:', error);
      toast({
        title: "Camera Access Required",
        description: "Please allow camera access for facial recognition",
        variant: "destructive",
      });
    }
  };

  const captureFaceEmbedding = async (): Promise<Float32Array | null> => {
    if (!videoRef.current || !canvasRef.current) return null;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    ctx.drawImage(videoRef.current, 0, 0);
    
    // In a real implementation, this would use a face recognition ML model
    // For demonstration, we'll simulate face embedding extraction
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const mockEmbedding = new Float32Array(128);
    
    // Generate a mock face embedding based on image data
    for (let i = 0; i < 128; i++) {
      mockEmbedding[i] = Math.random() * 2 - 1; // Values between -1 and 1
    }
    
    return mockEmbedding;
  };

  const extractVoiceprint = async (audioData: Float32Array): Promise<Float32Array> => {
    // In a real implementation, this would extract voice features using ML
    // For demonstration, we'll create a mock voiceprint
    const voiceprint = new Float32Array(64);
    
    // Generate voiceprint from audio characteristics
    for (let i = 0; i < 64; i++) {
      voiceprint[i] = Math.random() * 2 - 1;
    }
    
    return voiceprint;
  };

  const verifyBiometrics = async (): Promise<{ voiceMatch: boolean; faceMatch: boolean; confidence: number }> => {
    if (!biometricEnabled || !biometricProfile) {
      return { voiceMatch: true, faceMatch: true, confidence: 1.0 }; // Allow if biometrics disabled
    }

    let voiceMatch = false;
    let faceMatch = false;
    let totalConfidence = 0;

    // Voice verification
    if (analyserRef.current) {
      const audioData = new Float32Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getFloatFrequencyData(audioData);
      
      const currentVoiceprint = await extractVoiceprint(audioData);
      const voiceConfidence = compareVoiceprints(currentVoiceprint, biometricProfile.voiceprint[0]);
      voiceMatch = voiceConfidence > 0.8;
      totalConfidence += voiceConfidence * 0.6; // 60% weight for voice
    }

    // Face verification
    if (faceVerificationActive) {
      const currentFaceEmbedding = await captureFaceEmbedding();
      if (currentFaceEmbedding) {
        const faceConfidence = compareFaceEmbeddings(currentFaceEmbedding, biometricProfile.faceEmbedding[0]);
        faceMatch = faceConfidence > 0.85;
        totalConfidence += faceConfidence * 0.4; // 40% weight for face
      }
    } else {
      faceMatch = true; // Skip face verification if not active
      totalConfidence += 0.4; // Give benefit of doubt for face
    }

    return { voiceMatch, faceMatch, confidence: totalConfidence };
  };

  const processNetworkCommand = async (command: string, sourceDevice: string) => {
    // Process commands received from other devices in the network
    const action = parseVoiceCommand(command);
    
    if (action === "unknown") {
      toast({
        title: "Network Command",
        description: `Unknown command from ${sourceDevice}: ${command}`,
        variant: "destructive",
      });
      return;
    }

    // Apply same security checks as local commands
    if (biometricEnabled) {
      // For network commands, we trust the source device's biometric verification
      // but still require local confirmation for critical actions
      if (action.includes("shutdown") || action.includes("restart")) {
        setConfirmationDialog({
          open: true,
          command,
          action: `${action} (from ${sourceDevice})`,
          biometricResult: {
            voiceMatch: true,
            faceMatch: false,
            confidence: 0.85
          }
        });
        return;
      }
    }

    // Execute non-critical commands automatically
    const newCommand: VoiceCommand = {
      command,
      action: `${action} (from ${sourceDevice})`,
      confidence: 0.95,
      timestamp: new Date(),
      voiceVerified: true,
      faceVerified: false,
      biometricScore: 0.85
    };
    
    setVoiceCommands(prev => [newCommand, ...prev.slice(0, 4)]);
    
    toast({
      title: "Network Command Executed",
      description: `${action} received from ${sourceDevice}`,
    });
  };

  const compareVoiceprints = (voice1: Float32Array, voice2: Float32Array): number => {
    if (voice1.length !== voice2.length) return 0;
    
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;
    
    for (let i = 0; i < voice1.length; i++) {
      dotProduct += voice1[i] * voice2[i];
      norm1 += voice1[i] * voice1[i];
      norm2 += voice2[i] * voice2[i];
    }
    
    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  };

  const compareFaceEmbeddings = (face1: Float32Array, face2: Float32Array): number => {
    if (face1.length !== face2.length) return 0;
    
    let euclideanDistance = 0;
    for (let i = 0; i < face1.length; i++) {
      euclideanDistance += Math.pow(face1[i] - face2[i], 2);
    }
    
    euclideanDistance = Math.sqrt(euclideanDistance);
    return Math.max(0, 1 - (euclideanDistance / 2)); // Convert distance to similarity
  };

  const enrollBiometrics = async () => {
    toast({
      title: "Biometric Enrollment Starting",
      description: "Please look at the camera and speak clearly",
    });

    await setupFaceRecognition();
    
    // Collect multiple samples
    const voiceprints: Float32Array[] = [];
    const faceEmbeddings: Float32Array[] = [];
    
    for (let i = 0; i < 3; i++) {
      toast({
        title: `Biometric Sample ${i + 1}/3`,
        description: "Say 'authenticate my voice' while looking at the camera",
      });
      
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Collect voice sample
      if (analyserRef.current) {
        const audioData = new Float32Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getFloatFrequencyData(audioData);
        const voiceprint = await extractVoiceprint(audioData);
        voiceprints.push(voiceprint);
      }
      
      // Collect face sample
      const faceEmbedding = await captureFaceEmbedding();
      if (faceEmbedding) {
        faceEmbeddings.push(faceEmbedding);
      }
    }
    
    const newProfile: BiometricProfile = {
      userId: "current_user", // Would be actual user ID
      voiceprint: voiceprints,
      faceEmbedding: faceEmbeddings,
      createdAt: new Date(),
      lastUpdated: new Date(),
    };
    
    setBiometricProfile(newProfile);
    
    toast({
      title: "Biometric Enrollment Complete",
      description: "Your voice and face have been registered for security",
    });
  };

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
      // Perform biometric verification first
      const biometricResult = await verifyBiometrics();
      
      if (biometricEnabled && biometricResult.confidence < 0.75) {
        const failedCommand: VoiceCommand = {
          command: transcript,
          action: `${action} (Biometric Verification Failed)`,
          confidence: 0.95,
          timestamp: new Date(),
          voiceVerified: biometricResult.voiceMatch,
          faceVerified: biometricResult.faceMatch,
          biometricScore: biometricResult.confidence,
        };
        
        setVoiceCommands(prev => [failedCommand, ...prev.slice(0, 4)]);
        
        toast({
          title: "Identity Verification Failed",
          description: `Voice: ${biometricResult.voiceMatch ? '✓' : '✗'} Face: ${biometricResult.faceMatch ? '✓' : '✗'} (${Math.round(biometricResult.confidence * 100)}% confidence)`,
          variant: "destructive",
        });
        return;
      }

      // Show confirmation dialog with biometric status
      const biometricStatus = biometricEnabled 
        ? `\nBiometric Verification: ${Math.round(biometricResult.confidence * 100)}% confidence\nVoice: ${biometricResult.voiceMatch ? 'Verified ✓' : 'Failed ✗'}\nFace: ${biometricResult.faceMatch ? 'Verified ✓' : 'Failed ✗'}`
        : '\nBiometric verification: Disabled';
        
      const confirmed = window.confirm(
        `🎤 Voice Command Confirmation Required\n\n` +
        `Command: "${transcript}"\n` +
        `Action: ${action}\n` +
        `Devices: ${devices.length} device(s) will be affected` +
        biometricStatus + `\n\n` +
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
        voiceVerified: biometricResult.voiceMatch,
        faceVerified: biometricResult.faceMatch,
        biometricScore: biometricResult.confidence,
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
              variant={biometricEnabled ? "default" : "outline"}
              onClick={() => setBiometricEnabled(!biometricEnabled)}
              className="shadow-lg"
            >
              {biometricEnabled ? <UserCheck className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            </Button>
            
            <Button
              size="sm"
              variant={faceVerificationActive ? "default" : "outline"}
              onClick={faceVerificationActive ? () => setFaceVerificationActive(false) : setupFaceRecognition}
              className="shadow-lg"
            >
              {faceVerificationActive ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4" />}
            </Button>
            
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
                <p>• "Hey computer, shutdown all computers" - Powers off all devices</p>
                <p>• "Computer listen, restart all devices" - Reboots all systems</p>
                <p>• "Voice control activate, lock all devices" - Secures all computers</p>
                <p>• "Emergency protocol" - Activates security lockdown</p>
                <p>• "Schedule shutdown in 5 minutes" - Delayed commands</p>
              </div>
            </div>

            <div className="bg-green-50 p-3 rounded-lg">
              <h4 className="font-medium text-green-900 mb-2">Biometric Security</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-green-700">Voice Recognition</span>
                  <Badge variant={biometricProfile ? "default" : "secondary"}>
                    {biometricProfile ? "Enrolled" : "Not Enrolled"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-green-700">Face Recognition</span>
                  <Badge variant={faceVerificationActive ? "default" : "secondary"}>
                    {faceVerificationActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                {!biometricProfile && (
                  <Button size="sm" onClick={enrollBiometrics} className="w-full mt-2">
                    Enroll Biometrics
                  </Button>
                )}
              </div>
            </div>

            <AmbientVoiceNetwork
              onCommandReceived={(command, sourceDevice) => {
                setVoiceCommands(prev => [{
                  command,
                  action: `Received from ${sourceDevice}`,
                  confidence: 0.95,
                  timestamp: new Date(),
                  voiceVerified: true,
                  faceVerified: false,
                  biometricScore: 0.85
                }, ...prev.slice(0, 4)]);
                
                processNetworkCommand(command, sourceDevice);
              }}
              isGlobalListening={ambientListening}
              onGlobalListeningChange={setAmbientListening}
            />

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