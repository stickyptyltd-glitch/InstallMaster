import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Computer, Cog, Shield, Zap, Users, Cloud } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="container mx-auto px-6 py-8">
        <nav className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <Cog className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">DeviceSync Pro</h1>
              <p className="text-sm text-gray-500">Enterprise Edition</p>
            </div>
          </div>
          <Button 
            onClick={() => window.location.href = "/api/login"}
            className="bg-primary hover:bg-blue-700"
          >
            Sign In
          </Button>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-16 text-center">
        <h2 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
          Universal PC Configuration Management
        </h2>
        <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
          Seamlessly install software packages and deploy configurations to any PC using USB or network sync. 
          Cross-platform support with offline-first capabilities.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button 
            size="lg" 
            onClick={() => window.location.href = "/api/login"}
            className="bg-primary hover:bg-blue-700"
          >
            Get Started Free
          </Button>
          <Button size="lg" variant="outline">
            Watch Demo
          </Button>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container mx-auto px-6 py-16">
        <h3 className="text-3xl font-bold text-center text-gray-900 mb-12">
          Everything you need to manage your device fleet
        </h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <Card>
            <CardHeader>
              <Computer className="w-8 h-8 text-primary mb-2" />
              <CardTitle>Cross-Platform Support</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Deploy configurations to Windows, macOS, and Linux devices with platform-specific optimizations.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Cloud className="w-8 h-8 text-primary mb-2" />
              <CardTitle>Offline-First Sync</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Work offline and sync when internet is available. USB deployment for air-gapped environments.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Cog className="w-8 h-8 text-primary mb-2" />
              <CardTitle>Git-Like Versioning</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Version control for configurations with branching, merging, and rollback capabilities.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Shield className="w-8 h-8 text-primary mb-2" />
              <CardTitle>Enterprise Security</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Role-based access control, encrypted deployments, and audit trails for compliance.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Zap className="w-8 h-8 text-primary mb-2" />
              <CardTitle>Real-Time Monitoring</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Live device status, deployment progress tracking, and instant notifications.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Users className="w-8 h-8 text-primary mb-2" />
              <CardTitle>Team Collaboration</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Share configurations, collaborate on deployments, and manage team permissions.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary text-white py-16">
        <div className="container mx-auto px-6 text-center">
          <h3 className="text-3xl font-bold mb-4">
            Ready to streamline your PC management?
          </h3>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of IT professionals using DeviceSync Pro to manage their device fleets.
          </p>
          <Button 
            size="lg" 
            variant="secondary"
            onClick={() => window.location.href = "/api/login"}
          >
            Start Your Free Trial
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-6 py-8 border-t border-gray-200">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center space-x-3 mb-4 md:mb-0">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Cog className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-gray-900">DeviceSync Pro</span>
          </div>
          <p className="text-sm text-gray-500">
            © 2024 DeviceSync Pro. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
