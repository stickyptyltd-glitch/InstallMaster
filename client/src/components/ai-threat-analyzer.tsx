import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Shield, AlertTriangle, CheckCircle, Brain, Eye, Zap } from "lucide-react";

interface ThreatAnalysis {
  commandRisk: "low" | "medium" | "high" | "critical";
  riskScore: number;
  contextualFactors: string[];
  recommendedAction: string;
  mitigations: string[];
  timeOfDay: boolean;
  userBehaviorPattern: boolean;
  deviceContext: boolean;
  networkSecurity: boolean;
}

interface AiThreatAnalyzerProps {
  command: string;
  userContext: {
    location?: string;
    timeZone?: string;
    recentActivity?: string[];
    deviceCount?: number;
  };
  onAnalysisComplete: (analysis: ThreatAnalysis) => void;
}

export default function AiThreatAnalyzer({ command, userContext, onAnalysisComplete }: AiThreatAnalyzerProps) {
  const [analysis, setAnalysis] = useState<ThreatAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    analyzeCommand();
  }, [command, userContext]);

  const analyzeCommand = async () => {
    setIsAnalyzing(true);
    setProgress(0);

    // Simulate AI analysis phases
    const phases = [
      { name: "Parsing command structure", weight: 20 },
      { name: "Contextual risk assessment", weight: 25 },
      { name: "Behavioral pattern analysis", weight: 20 },
      { name: "Network security evaluation", weight: 15 },
      { name: "Generating recommendations", weight: 20 }
    ];

    for (let i = 0; i < phases.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 400));
      setProgress(prev => prev + phases[i].weight);
    }

    // Advanced AI analysis logic
    const riskFactors = analyzeRiskFactors(command, userContext);
    const behaviorAnalysis = analyzeBehaviorPattern(userContext);
    const contextualSecurity = analyzeContextualSecurity(userContext);
    
    const finalAnalysis: ThreatAnalysis = {
      commandRisk: calculateOverallRisk(riskFactors),
      riskScore: riskFactors.totalScore,
      contextualFactors: riskFactors.factors,
      recommendedAction: generateRecommendation(riskFactors),
      mitigations: generateMitigations(riskFactors),
      timeOfDay: isTimeOfDaySecure(),
      userBehaviorPattern: behaviorAnalysis.isNormal,
      deviceContext: contextualSecurity.isSecure,
      networkSecurity: contextualSecurity.networkSecure
    };

    setAnalysis(finalAnalysis);
    setIsAnalyzing(false);
    onAnalysisComplete(finalAnalysis);
  };

  const analyzeRiskFactors = (cmd: string, context: any) => {
    const factors: string[] = [];
    let score = 0;

    // Command analysis
    if (cmd.toLowerCase().includes("shutdown") || cmd.toLowerCase().includes("restart")) {
      factors.push("System power management command detected");
      score += 30;
    }
    
    if (cmd.toLowerCase().includes("all") || cmd.toLowerCase().includes("everything")) {
      factors.push("Bulk operation affecting multiple devices");
      score += 25;
    }

    if (cmd.toLowerCase().includes("emergency") || cmd.toLowerCase().includes("urgent")) {
      factors.push("Emergency protocol activation");
      score += 40;
    }

    // Context analysis
    const currentHour = new Date().getHours();
    if (currentHour < 6 || currentHour > 22) {
      factors.push("Command issued outside normal hours");
      score += 15;
    }

    if (context.deviceCount && context.deviceCount > 10) {
      factors.push("Large device environment detected");
      score += 10;
    }

    return { totalScore: Math.min(score, 100), factors };
  };

  const analyzeBehaviorPattern = (context: any) => {
    // Simulate behavior analysis
    const recentCommands = context.recentActivity || [];
    const isNormal = recentCommands.length < 5; // Simple heuristic
    
    return { isNormal };
  };

  const analyzeContextualSecurity = (context: any) => {
    return {
      isSecure: Math.random() > 0.2, // Simulate security check
      networkSecure: Math.random() > 0.1
    };
  };

  const calculateOverallRisk = (riskFactors: any): "low" | "medium" | "high" | "critical" => {
    const score = riskFactors.totalScore;
    if (score >= 80) return "critical";
    if (score >= 60) return "high";
    if (score >= 30) return "medium";
    return "low";
  };

  const generateRecommendation = (riskFactors: any): string => {
    const score = riskFactors.totalScore;
    if (score >= 80) return "BLOCK: Command poses significant security risk";
    if (score >= 60) return "RESTRICT: Require additional authentication";
    if (score >= 30) return "CAUTION: Proceed with enhanced monitoring";
    return "ALLOW: Low risk command approved";
  };

  const generateMitigations = (riskFactors: any): string[] => {
    const mitigations: string[] = [];
    const score = riskFactors.totalScore;
    
    if (score >= 60) {
      mitigations.push("Require secondary biometric confirmation");
      mitigations.push("Implement 30-second delay with cancellation option");
      mitigations.push("Send immediate alert to security team");
    } else if (score >= 30) {
      mitigations.push("Log detailed audit trail");
      mitigations.push("Enable real-time monitoring");
    }
    
    mitigations.push("Verify user location matches expected pattern");
    return mitigations;
  };

  const isTimeOfDaySecure = (): boolean => {
    const hour = new Date().getHours();
    return hour >= 6 && hour <= 22;
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "critical": return "destructive";
      case "high": return "destructive";
      case "medium": return "outline";
      case "low": return "default";
      default: return "secondary";
    }
  };

  const getRiskIcon = (risk: string) => {
    switch (risk) {
      case "critical": return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case "high": return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      case "medium": return <Shield className="w-4 h-4 text-yellow-500" />;
      case "low": return <CheckCircle className="w-4 h-4 text-green-500" />;
      default: return <Shield className="w-4 h-4" />;
    }
  };

  if (isAnalyzing) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-blue-500" />
            AI Threat Analysis in Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Progress value={progress} className="w-full" />
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Zap className="w-4 h-4 animate-pulse" />
              Analyzing command structure and context...
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analysis) return null;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-blue-500" />
            AI Security Analysis
          </div>
          <Badge variant={getRiskColor(analysis.commandRisk)} className="flex items-center gap-1">
            {getRiskIcon(analysis.commandRisk)}
            {analysis.commandRisk.toUpperCase()}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-sm font-medium">Risk Score</div>
            <div className="flex items-center gap-2">
              <Progress value={analysis.riskScore} className="flex-1" />
              <span className="text-sm font-mono">{analysis.riskScore}/100</span>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="text-sm font-medium">Security Factors</div>
            <div className="grid grid-cols-2 gap-1 text-xs">
              <div className="flex items-center gap-1">
                {analysis.timeOfDay ? <CheckCircle className="w-3 h-3 text-green-500" /> : <AlertTriangle className="w-3 h-3 text-red-500" />}
                Time
              </div>
              <div className="flex items-center gap-1">
                {analysis.userBehaviorPattern ? <CheckCircle className="w-3 h-3 text-green-500" /> : <AlertTriangle className="w-3 h-3 text-red-500" />}
                Behavior
              </div>
              <div className="flex items-center gap-1">
                {analysis.deviceContext ? <CheckCircle className="w-3 h-3 text-green-500" /> : <AlertTriangle className="w-3 h-3 text-red-500" />}
                Context
              </div>
              <div className="flex items-center gap-1">
                {analysis.networkSecurity ? <CheckCircle className="w-3 h-3 text-green-500" /> : <AlertTriangle className="w-3 h-3 text-red-500" />}
                Network
              </div>
            </div>
          </div>
        </div>

        <Alert>
          <Eye className="w-4 h-4" />
          <AlertDescription>
            <strong>Recommendation:</strong> {analysis.recommendedAction}
          </AlertDescription>
        </Alert>

        {analysis.contextualFactors.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium">Risk Factors Detected</div>
            <div className="space-y-1">
              {analysis.contextualFactors.map((factor, index) => (
                <div key={index} className="text-xs text-gray-600 flex items-center gap-2">
                  <AlertTriangle className="w-3 h-3 text-yellow-500" />
                  {factor}
                </div>
              ))}
            </div>
          </div>
        )}

        {analysis.mitigations.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium">Recommended Mitigations</div>
            <div className="space-y-1">
              {analysis.mitigations.map((mitigation, index) => (
                <div key={index} className="text-xs text-gray-600 flex items-center gap-2">
                  <Shield className="w-3 h-3 text-blue-500" />
                  {mitigation}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}