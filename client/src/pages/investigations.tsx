import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertInvestigationSchema } from "@shared/schema";
import { z } from "zod";
import { 
  Search, 
  Plus, 
  AlertTriangle, 
  Shield, 
  Eye, 
  Clock,
  FileText,
  Camera,
  Network,
  HardDrive,
  Upload,
  Download
} from "lucide-react";
import type { Investigation, Evidence, Device } from "@shared/schema";

const investigationFormSchema = insertInvestigationSchema.extend({});

type InvestigationFormData = z.infer<typeof investigationFormSchema>;

export default function Investigations() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedInvestigation, setSelectedInvestigation] = useState<Investigation | null>(null);

  const form = useForm<InvestigationFormData>({
    resolver: zodResolver(investigationFormSchema),
    defaultValues: {
      title: "",
      description: "",
      severity: "medium",
      status: "open",
      incidentType: "security_breach",
    },
  });

  const { data: investigations, isLoading } = useQuery<Investigation[]>({
    queryKey: ["/api/investigations"],
    enabled: isAuthenticated,
  });

  const { data: evidence } = useQuery<Evidence[]>({
    queryKey: ["/api/evidence"],
    enabled: isAuthenticated,
  });

  const { data: devices } = useQuery<Device[]>({
    queryKey: ["/api/devices"],
    enabled: isAuthenticated,
  });

  const createInvestigationMutation = useMutation({
    mutationFn: async (data: InvestigationFormData) => {
      const response = await apiRequest("POST", "/api/investigations", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Investigation Created",
        description: "New security investigation has been opened",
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
        title: "Error",
        description: "Failed to create investigation",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InvestigationFormData) => {
    createInvestigationMutation.mutate(data);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-100 text-red-800 border-red-200";
      case "high":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "low":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "investigating":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "resolved":
        return "bg-green-100 text-green-800 border-green-200";
      case "closed":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getIncidentIcon = (type: string) => {
    switch (type) {
      case "security_breach":
        return <Shield className="w-5 h-5 text-red-600" />;
      case "malware":
        return <AlertTriangle className="w-5 h-5 text-orange-600" />;
      case "unauthorized_access":
        return <Eye className="w-5 h-5 text-purple-600" />;
      case "data_loss":
        return <HardDrive className="w-5 h-5 text-blue-600" />;
      default:
        return <Search className="w-5 h-5" />;
    }
  };

  const getEvidenceIcon = (type: string) => {
    switch (type) {
      case "log_file":
        return <FileText className="w-4 h-4" />;
      case "screenshot":
        return <Camera className="w-4 h-4" />;
      case "network_trace":
        return <Network className="w-4 h-4" />;
      case "file_hash":
        return <HardDrive className="w-4 h-4" />;
      case "memory_dump":
        return <Download className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getInvestigationEvidence = (investigationId: number) => {
    return evidence?.filter(e => e.investigationId === investigationId) || [];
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
                <h2 className="text-2xl font-semibold text-gray-900">Security Investigations</h2>
                <p className="text-gray-600 mt-1">Track and investigate security incidents across your PC fleet</p>
              </div>
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-primary hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    New Investigation
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Create Security Investigation</DialogTitle>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Investigation Title</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Suspicious network activity detected" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="incidentType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Incident Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select incident type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="security_breach">Security Breach</SelectItem>
                                <SelectItem value="malware">Malware Detection</SelectItem>
                                <SelectItem value="unauthorized_access">Unauthorized Access</SelectItem>
                                <SelectItem value="data_loss">Data Loss</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="severity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Severity</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select severity" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="critical">Critical</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="deviceId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Affected Device</FormLabel>
                            <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select device" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {devices?.map((device) => (
                                  <SelectItem key={device.id} value={device.id.toString()}>
                                    {device.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Describe the security incident in detail..." 
                                {...field} 
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end space-x-2 pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsCreateDialogOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={createInvestigationMutation.isPending}
                          className="bg-primary hover:bg-blue-700"
                        >
                          {createInvestigationMutation.isPending ? "Creating..." : "Create Investigation"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Investigation Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Open Cases</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {investigations?.filter(i => i.status === "open").length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Search className="w-6 h-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Critical Cases</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {investigations?.filter(i => i.severity === "critical").length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Evidence Items</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{evidence?.length || 0}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Resolved Today</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {investigations?.filter(i => 
                        i.status === "resolved" && 
                        i.updatedAt && 
                        new Date(i.updatedAt).toDateString() === new Date().toDateString()
                      ).length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Shield className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {investigations?.map((investigation) => {
                const investigationEvidence = getInvestigationEvidence(investigation.id);
                const device = devices?.find(d => d.id === investigation.deviceId);
                
                return (
                  <Card key={investigation.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-3">
                          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                            {getIncidentIcon(investigation.incidentType)}
                          </div>
                          <div className="flex-1">
                            <CardTitle className="text-lg">{investigation.title}</CardTitle>
                            <p className="text-sm text-gray-500">Case #{investigation.caseNumber || `INV-${investigation.id}`}</p>
                          </div>
                        </div>
                        <div className="flex flex-col space-y-2">
                          <Badge className={getSeverityColor(investigation.severity)}>
                            {investigation.severity.toUpperCase()}
                          </Badge>
                          <Badge className={getStatusColor(investigation.status)}>
                            {investigation.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600">{investigation.description}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-900">Incident Type</p>
                          <p className="text-gray-600">{investigation.incidentType.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Affected Device</p>
                          <p className="text-gray-600">{device?.name || "Unknown"}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Created</p>
                          <p className="text-gray-600">
                            {investigation.createdAt ? new Date(investigation.createdAt).toLocaleDateString() : "Unknown"}
                          </p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Evidence</p>
                          <p className="text-gray-600">{investigationEvidence.length} items</p>
                        </div>
                      </div>

                      {investigationEvidence.length > 0 && (
                        <div>
                          <p className="font-medium text-gray-900 text-sm mb-2">Recent Evidence</p>
                          <div className="space-y-2">
                            {investigationEvidence.slice(0, 3).map((evidenceItem) => (
                              <div key={evidenceItem.id} className="flex items-center space-x-2 text-sm">
                                {getEvidenceIcon(evidenceItem.evidenceType)}
                                <span className="text-gray-600">{evidenceItem.description}</span>
                              </div>
                            ))}
                            {investigationEvidence.length > 3 && (
                              <p className="text-xs text-gray-500">+{investigationEvidence.length - 3} more items</p>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex space-x-2 pt-2">
                        <Button size="sm" variant="outline">
                          <Eye className="w-3 h-3 mr-1" />
                          View Details
                        </Button>
                        <Button size="sm" variant="outline">
                          <Upload className="w-3 h-3 mr-1" />
                          Add Evidence
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {investigations && investigations.length === 0 && (
            <Card className="text-center py-12">
              <CardContent>
                <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Investigations</h3>
                <p className="text-gray-500 mb-4">
                  No security investigations have been created yet. Start by creating your first case.
                </p>
                <Button 
                  onClick={() => setIsCreateDialogOpen(true)}
                  className="bg-primary hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Investigation
                </Button>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}