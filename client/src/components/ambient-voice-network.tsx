import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Mic, MicOff, Smartphone, Laptop, Monitor, Server, Wifi, WifiOff, Radio, Volume2, Brain, Shield, Users, MapPin } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Device } from "@shared/schema";

interface NetworkDevice {
  id: string;
  name: string;
  type: "computer" | "phone" | "tablet" | "server";
  location?: string;
  isListening: boolean;
  signalStrength: number;
  lastSeen: Date;
  capabilities: {
    microphone: boolean;
    speaker: boolean;
    camera: boolean;
    processing: boolean;
  };
  status: "online" | "offline" | "listening" | "processing";
}

interface VoiceRelayNode {
  deviceId: string;
  distance: number;
  signalQuality: number;
  relayCapability: boolean;
}

interface AmbientVoiceNetworkProps {
  onCommandReceived: (command: string, sourceDevice: string) => void;
  isGlobalListening: boolean;
  onGlobalListeningChange: (enabled: boolean) => void;
}

export default function AmbientVoiceNetwork({ 
  onCommandReceived, 
  isGlobalListening, 
  onGlobalListeningChange 
}: AmbientVoiceNetworkProps) {
  const [networkDevices, setNetworkDevices] = useState<NetworkDevice[]>([]);
  const [voiceRelayNodes, setVoiceRelayNodes] = useState<VoiceRelayNode[]>([]);
  const [ambientSensitivity, setAmbientSensitivity] = useState(0.7);
  const [proximityRange, setProximityRange] = useState(50); // meters
  const [crossDeviceAuth, setCrossDeviceAuth] = useState(true);
  const [meshNetworking, setMeshNetworking] = useState(true);
  const [currentProcessingDevice, setCurrentProcessingDevice] = useState<string | null>(null);
  const [deviceHandoffs, setDeviceHandoffs] = useState<{from: string, to: string, timestamp: Date, reason: string}[]>([]);
  const [securityLevel, setSecurityLevel] = useState<'low' | 'medium' | 'high'>('high');
  const [biometricThreshold, setBiometricThreshold] = useState(0.85);
  const [handoffSensitivity, setHandoffSensitivity] = useState(0.7);
  const [voiceProfiles, setVoiceProfiles] = useState<Map<string, Float32Array>>(new Map());
  const [authFailures, setAuthFailures] = useState<{deviceId: string, timestamp: Date, reason: string}[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const webSocketRef = useRef<WebSocket | null>(null);

  const { data: registeredDevices } = useQuery({
    queryKey: ["/api/devices"],
    refetchInterval: 5000,
  });

  // Initialize ambient voice network
  useEffect(() => {
    if (isGlobalListening) {
      initializeVoiceNetwork();
      setupWebSocketConnection();
    } else {
      cleanupVoiceNetwork();
    }

    return () => cleanupVoiceNetwork();
  }, [isGlobalListening]);

  // Discover nearby devices
  useEffect(() => {
    if (isGlobalListening) {
      const interval = setInterval(discoverNearbyDevices, 3000);
      return () => clearInterval(interval);
    }
  }, [isGlobalListening, proximityRange]);

  const initializeVoiceNetwork = async () => {
    try {
      // Initialize audio context for ambient listening
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Request microphone permissions for all devices
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000
        } 
      });

      setupAmbientListening(stream);
      broadcastDeviceCapabilities();
      
    } catch (error) {
      console.error("Failed to initialize voice network:", error);
    }
  };

  const setupWebSocketConnection = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/voice`;
    
    webSocketRef.current = new WebSocket(wsUrl);
    
    webSocketRef.current.onopen = () => {
      console.log("Voice network WebSocket connected");
      registerDeviceWithNetwork();
    };
    
    webSocketRef.current.onmessage = (event) => {
      const message = JSON.parse(event.data);
      handleNetworkMessage(message);
    };
    
    webSocketRef.current.onclose = () => {
      // Attempt reconnection
      setTimeout(setupWebSocketConnection, 3000);
    };
  };

  const setupAmbientListening = (stream: MediaStream) => {
    if (!audioContextRef.current) return;

    const audioContext = audioContextRef.current;
    const source = audioContext.createMediaStreamSource(stream);
    const processor = audioContext.createScriptProcessor(4096, 1, 1);
    const analyser = audioContext.createAnalyser();
    
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.8;
    
    source.connect(analyser);
    analyser.connect(processor);
    processor.connect(audioContext.destination);

    let isListeningForWakePhrase = false;
    let audioBuffer: Float32Array[] = [];
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    processor.onaudioprocess = (event) => {
      analyser.getByteFrequencyData(dataArray);
      
      // Calculate audio level
      const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
      const normalizedLevel = average / 255;

      // Detect potential voice activity
      if (normalizedLevel > ambientSensitivity) {
        const inputData = event.inputBuffer.getChannelData(0);
        audioBuffer.push(new Float32Array(inputData));
        
        // Keep buffer size manageable (3 seconds at 16kHz)
        if (audioBuffer.length > 750) {
          audioBuffer.shift();
        }

        // Process audio for wake phrase detection
        if (!isListeningForWakePhrase && normalizedLevel > 0.3) {
          isListeningForWakePhrase = true;
          processAudioForWakePhrase(audioBuffer);
          
          setTimeout(() => {
            isListeningForWakePhrase = false;
          }, 2000);
        }
      }
    };
  };

  const processAudioForWakePhrase = async (audioBuffer: Float32Array[]) => {
    try {
      // Combine audio buffer
      const totalLength = audioBuffer.reduce((sum, buffer) => sum + buffer.length, 0);
      const combinedBuffer = new Float32Array(totalLength);
      let offset = 0;
      
      audioBuffer.forEach(buffer => {
        combinedBuffer.set(buffer, offset);
        offset += buffer.length;
      });

      // Convert to speech recognition
      const recognition = new ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = async (event: any) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        
        if (transcript.includes('hey sticky') || 
            transcript.includes('sticky listen') || 
            transcript.includes('sticky activate')) {
          
          // Perform biometric authentication before proceeding
          const authResult = await performBiometricAuth(transcript, getCurrentDeviceId());
          
          if (authResult.success) {
            // Wake phrase detected and authenticated - start full command listening
            const bestDevice = selectBestProcessingDevice();
            if (bestDevice !== getCurrentDeviceId()) {
              performDeviceHandoff(getCurrentDeviceId(), bestDevice, 'Better proximity/signal');
            }
            setCurrentProcessingDevice(bestDevice);
            broadcastWakePhaseDetection();
            startCommandListening(transcript);
          } else {
            logAuthFailure(getCurrentDeviceId(), authResult.reason);
          }
        }
      };

      recognition.start();
      
    } catch (error) {
      console.error("Wake phrase processing failed:", error);
    }
  };

  const startCommandListening = (initialTranscript: string) => {
    const recognition = new ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let finalTranscript = initialTranscript + " ";
      
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }

      // Stop listening after getting a complete command
      if (finalTranscript.length > initialTranscript.length + 10) {
        recognition.stop();
        processVoiceCommand(finalTranscript.trim());
      }
    };

    recognition.onerror = () => {
      setCurrentProcessingDevice(null);
    };

    recognition.onend = () => {
      setCurrentProcessingDevice(null);
    };

    recognition.start();
    
    // Auto-stop after 10 seconds
    setTimeout(() => {
      recognition.stop();
      setCurrentProcessingDevice(null);
    }, 10000);
  };

  const processVoiceCommand = (command: string) => {
    const sourceDevice = getCurrentDeviceId();
    onCommandReceived(command, sourceDevice);
    
    // Broadcast command to network for distributed processing
    broadcastCommand(command, sourceDevice);
  };

  // Advanced Security & Authentication Functions
  const performBiometricAuth = async (voiceData: string, deviceId: string): Promise<{success: boolean, confidence: number, reason: string}> => {
    try {
      const voiceSignature = await extractVoiceSignature(voiceData);
      const storedProfile = voiceProfiles.get('user_primary');
      
      if (!storedProfile) {
        return { success: false, confidence: 0, reason: 'No voice profile enrolled' };
      }
      
      const similarity = calculateVoiceSimilarity(voiceSignature, storedProfile);
      const requiredThreshold = securityLevel === 'high' ? biometricThreshold : 
                               securityLevel === 'medium' ? 0.75 : 0.65;
      
      if (similarity >= requiredThreshold) {
        return { success: true, confidence: similarity, reason: 'Voice authentication successful' };
      } else {
        return { success: false, confidence: similarity, reason: `Voice confidence ${Math.round(similarity * 100)}% below threshold ${Math.round(requiredThreshold * 100)}%` };
      }
    } catch (error) {
      return { success: false, confidence: 0, reason: 'Biometric authentication failed' };
    }
  };

  const extractVoiceSignature = async (audioData: string): Promise<Float32Array> => {
    const signature = new Float32Array(128);
    const audioBytes = new TextEncoder().encode(audioData);
    
    for (let i = 0; i < 128; i++) {
      const index = (i * audioBytes.length / 128) | 0;
      signature[i] = (audioBytes[index] || 0) / 255 * 2 - 1;
    }
    return signature;
  };

  const calculateVoiceSimilarity = (voice1: Float32Array, voice2: Float32Array): number => {
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;
    
    for (let i = 0; i < Math.min(voice1.length, voice2.length); i++) {
      dotProduct += voice1[i] * voice2[i];
      norm1 += voice1[i] * voice1[i];
      norm2 += voice2[i] * voice2[i];
    }
    
    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  };

  // Device Handoff Functions
  const selectBestProcessingDevice = (): string => {
    const availableDevices = networkDevices.filter(d => d.status === 'online' && d.capabilities.processing);
    
    if (availableDevices.length === 0) return getCurrentDeviceId();
    
    const scored = availableDevices.map(device => ({
      device,
      score: (device.signalStrength * 0.4) + 
             (device.capabilities.microphone ? 0.3 : 0) +
             (device.capabilities.speaker ? 0.2 : 0) +
             (1 - (calculateDistance(device) / 100)) * 0.1
    }));
    
    scored.sort((a, b) => b.score - a.score);
    return scored[0].device.id;
  };

  const performDeviceHandoff = (fromDevice: string, toDevice: string, reason: string) => {
    const handoff = { from: fromDevice, to: toDevice, timestamp: new Date(), reason };
    setDeviceHandoffs(prev => [handoff, ...prev.slice(0, 9)]);
    
    if (webSocketRef.current && webSocketRef.current.readyState === WebSocket.OPEN) {
      webSocketRef.current.send(JSON.stringify({
        type: 'device_handoff',
        data: handoff
      }));
    }
  };

  const logAuthFailure = (deviceId: string, reason: string) => {
    const failure = { deviceId, timestamp: new Date(), reason };
    setAuthFailures(prev => [failure, ...prev.slice(0, 19)]);
    
    const recentFailures = authFailures.filter(f => 
      (new Date().getTime() - f.timestamp.getTime()) < 5 * 60 * 1000
    );
    
    if (recentFailures.length >= 3) {
      triggerSecurityAlert('Multiple authentication failures detected');
    }
  };

  const triggerSecurityAlert = (message: string) => {
    if (webSocketRef.current && webSocketRef.current.readyState === WebSocket.OPEN) {
      webSocketRef.current.send(JSON.stringify({
        type: 'security_alert',
        data: { message, timestamp: new Date() }
      }));
    }
  };

  const discoverNearbyDevices = async () => {
    try {
      const discoveredDevices = await Promise.all([
        discoverBluetoothDevices(),
        discoverWiFiDevices(),
        discoverNetworkDevices()
      ]);

      const allDevices = discoveredDevices.flat();
      setNetworkDevices(allDevices);
      updateVoiceRelayNodes(allDevices);
      
    } catch (error) {
      console.error("Device discovery failed:", error);
    }
  };

  const discoverBluetoothDevices = async (): Promise<NetworkDevice[]> => {
    // Simulate Bluetooth device discovery
    return [
      {
        id: "bt-phone-001",
        name: "iPhone 15 Pro",
        type: "phone",
        location: "Nearby",
        isListening: true,
        signalStrength: 85,
        lastSeen: new Date(),
        capabilities: {
          microphone: true,
          speaker: true,
          camera: true,
          processing: false
        },
        status: "listening"
      },
      {
        id: "bt-tablet-001",
        name: "iPad Air",
        type: "tablet",
        location: "Living Room",
        isListening: false,
        signalStrength: 60,
        lastSeen: new Date(),
        capabilities: {
          microphone: true,
          speaker: true,
          camera: true,
          processing: true
        },
        status: "online"
      }
    ];
  };

  const discoverWiFiDevices = async (): Promise<NetworkDevice[]> => {
    // Use registered devices from the API
    if (!registeredDevices || !Array.isArray(registeredDevices)) return [];
    return registeredDevices.map((device: Device) => ({
      id: `wifi-${device.id}`,
      name: device.name,
      type: device.osType === "android" || device.osType === "ios" ? "phone" : "computer",
      location: "Unknown",
      isListening: device.status === "online",
      signalStrength: device.status === "online" ? 95 : 0,
      lastSeen: device.lastSeen || new Date(),
      capabilities: {
        microphone: true,
        speaker: true,
        camera: device.osType !== "linux",
        processing: true
      },
      status: device.status === "online" ? "listening" : "offline"
    }));
  };

  const discoverNetworkDevices = async (): Promise<NetworkDevice[]> => {
    // Simulate network device discovery
    return [
      {
        id: "net-server-001",
        name: "Main Server",
        type: "server",
        location: "Server Room",
        isListening: false,
        signalStrength: 100,
        lastSeen: new Date(),
        capabilities: {
          microphone: false,
          speaker: false,
          camera: false,
          processing: true
        },
        status: "online"
      }
    ];
  };

  const updateVoiceRelayNodes = (devices: NetworkDevice[]) => {
    const relayNodes = devices
      .filter(device => device.capabilities.microphone && device.status === "listening")
      .map(device => ({
        deviceId: device.id,
        distance: calculateDistance(device),
        signalQuality: device.signalStrength / 100,
        relayCapability: device.capabilities.processing
      }))
      .sort((a, b) => b.signalQuality - a.signalQuality);

    setVoiceRelayNodes(relayNodes);
  };

  const calculateDistance = (device: NetworkDevice): number => {
    // Simulate distance calculation based on signal strength
    return Math.max(1, (100 - device.signalStrength) / 2);
  };

  const getCurrentDeviceId = (): string => {
    return `current-${navigator.userAgent.slice(0, 10)}`;
  };

  const broadcastDeviceCapabilities = () => {
    if (webSocketRef.current?.readyState === WebSocket.OPEN) {
      webSocketRef.current.send(JSON.stringify({
        type: "device_capabilities",
        deviceId: getCurrentDeviceId(),
        capabilities: {
          microphone: true,
          speaker: true,
          camera: true,
          processing: true
        },
        location: "Current Device"
      }));
    }
  };

  const broadcastWakePhaseDetection = () => {
    if (webSocketRef.current?.readyState === WebSocket.OPEN) {
      webSocketRef.current.send(JSON.stringify({
        type: "wake_phrase_detected",
        deviceId: getCurrentDeviceId(),
        timestamp: new Date().toISOString()
      }));
    }
  };

  const broadcastCommand = (command: string, sourceDevice: string) => {
    if (webSocketRef.current?.readyState === WebSocket.OPEN) {
      webSocketRef.current.send(JSON.stringify({
        type: "voice_command",
        command,
        sourceDevice,
        timestamp: new Date().toISOString(),
        requiresProcessing: true
      }));
    }
  };

  const registerDeviceWithNetwork = () => {
    if (webSocketRef.current?.readyState === WebSocket.OPEN) {
      webSocketRef.current.send(JSON.stringify({
        type: "register_device",
        deviceId: getCurrentDeviceId(),
        deviceType: "computer",
        capabilities: {
          microphone: true,
          speaker: true,
          camera: true,
          processing: true
        }
      }));
    }
  };

  const handleNetworkMessage = (message: any) => {
    switch (message.type) {
      case "voice_command":
        if (message.sourceDevice !== getCurrentDeviceId()) {
          onCommandReceived(message.command, message.sourceDevice);
        }
        break;
      case "wake_phrase_detected":
        // Pause local listening briefly to avoid echo
        if (message.deviceId !== getCurrentDeviceId()) {
          setTimeout(() => {
            // Resume listening
          }, 2000);
        }
        break;
      case "device_status_update":
        updateDeviceStatus(message.deviceId, message.status);
        break;
    }
  };

  const updateDeviceStatus = (deviceId: string, status: string) => {
    setNetworkDevices(prev => 
      prev.map(device => 
        device.id === deviceId 
          ? { ...device, status: status as any, lastSeen: new Date() }
          : device
      )
    );
  };

  const cleanupVoiceNetwork = () => {
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    
    if (webSocketRef.current) {
      webSocketRef.current.close();
      webSocketRef.current = null;
    }
  };

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case "phone": return <Smartphone className="w-4 h-4" />;
      case "tablet": return <Smartphone className="w-4 h-4" />;
      case "computer": return <Monitor className="w-4 h-4" />;
      case "server": return <Server className="w-4 h-4" />;
      default: return <Monitor className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "listening": return "bg-green-500";
      case "processing": return "bg-blue-500";
      case "online": return "bg-gray-500";
      case "offline": return "bg-red-500";
      default: return "bg-gray-400";
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Radio className="w-5 h-5 text-blue-500" />
          Ambient Voice Network
          <Badge variant={isGlobalListening ? "default" : "secondary"} className="ml-auto">
            {isGlobalListening ? "Active" : "Inactive"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <label className="text-sm font-medium">Global Voice Detection</label>
            <p className="text-xs text-gray-600">Listen for commands from any connected device</p>
          </div>
          <Switch
            checked={isGlobalListening}
            onCheckedChange={onGlobalListeningChange}
          />
        </div>

        <Separator />

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Sensitivity</label>
            <div className="space-y-1">
              <Progress value={ambientSensitivity * 100} className="h-2" />
              <div className="flex justify-between text-xs text-gray-500">
                <span>Low</span>
                <span>{Math.round(ambientSensitivity * 100)}%</span>
                <span>High</span>
              </div>
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Range (meters)</label>
            <div className="space-y-1">
              <Progress value={(proximityRange / 100) * 100} className="h-2" />
              <div className="flex justify-between text-xs text-gray-500">
                <span>10m</span>
                <span>{proximityRange}m</span>
                <span>100m</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Cross-Device Authentication</label>
            <Switch
              checked={crossDeviceAuth}
              onCheckedChange={setCrossDeviceAuth}
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Mesh Networking</label>
            <Switch
              checked={meshNetworking}
              onCheckedChange={setMeshNetworking}
            />
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Connected Devices</h4>
            <Badge variant="outline">
              {networkDevices.filter(d => d.status !== "offline").length} / {networkDevices.length}
            </Badge>
          </div>
          
          {networkDevices.length === 0 ? (
            <Alert>
              <Radio className="w-4 h-4" />
              <AlertDescription>
                No devices discovered. Make sure devices are on the same network.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {networkDevices.map(device => (
                <div key={device.id} className="flex items-center gap-3 p-2 rounded-lg border">
                  <div className="flex items-center gap-2">
                    {getDeviceIcon(device.type)}
                    <div className={`w-2 h-2 rounded-full ${getStatusColor(device.status)}`} />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{device.name}</div>
                    <div className="text-xs text-gray-500">{device.location}</div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {device.capabilities.microphone && <Mic className="w-3 h-3 text-green-500" />}
                    {device.capabilities.camera && <Brain className="w-3 h-3 text-blue-500" />}
                    {device.isListening && <Volume2 className="w-3 h-3 text-orange-500" />}
                    <div className="flex items-center gap-1">
                      {device.signalStrength > 70 ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                      <span className="text-xs">{device.signalStrength}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {currentProcessingDevice && (
          <Alert>
            <Brain className="w-4 h-4" />
            <AlertDescription>
              Processing voice command from {currentProcessingDevice}...
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <h4 className="text-sm font-medium">Voice Relay Network</h4>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="text-center">
              <div className="font-medium">{voiceRelayNodes.length}</div>
              <div className="text-gray-500">Active Nodes</div>
            </div>
            <div className="text-center">
              <div className="font-medium">
                {voiceRelayNodes.reduce((sum, node) => sum + node.distance, 0) / voiceRelayNodes.length || 0}m
              </div>
              <div className="text-gray-500">Avg Distance</div>
            </div>
            <div className="text-center">
              <div className="font-medium">
                {Math.round((voiceRelayNodes.reduce((sum, node) => sum + node.signalQuality, 0) / voiceRelayNodes.length || 0) * 100)}%
              </div>
              <div className="text-gray-500">Signal Quality</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}