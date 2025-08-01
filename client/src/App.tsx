import { useState } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Devices from "@/pages/devices";
import Configurations from "@/pages/configurations";
import Packages from "@/pages/packages";
import InstallationAgents from "@/pages/installation-agents";
import AiAgents from "@/pages/ai-agents";
import AiNotifications from "@/pages/ai-notifications";
import VoiceControl from "@/pages/voice-control";
import Teams from "@/pages/teams";
import SecurityMonitoring from "@/pages/security-monitoring";
import Investigations from "@/pages/investigations";
import GlobalVoiceControl from "@/components/global-voice-control";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/devices" component={Devices} />
          <Route path="/configurations" component={Configurations} />
          <Route path="/packages" component={Packages} />
          <Route path="/installation-agents" component={InstallationAgents} />
          <Route path="/ai-agents" component={AiAgents} />
          <Route path="/ai-notifications" component={AiNotifications} />
          <Route path="/voice-control" component={VoiceControl} />
          <Route path="/security-monitoring" component={SecurityMonitoring} />
          <Route path="/investigations" component={Investigations} />
          <Route path="/teams" component={Teams} />
        </>
      )}
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const [globalVoiceVisible, setGlobalVoiceVisible] = useState(false);
  const { isAuthenticated } = useAuth();

  return (
    <>
      <Toaster />
      <Router />
      {isAuthenticated && (
        <GlobalVoiceControl 
          isVisible={globalVoiceVisible} 
          onToggle={() => setGlobalVoiceVisible(!globalVoiceVisible)} 
        />
      )}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContent />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;