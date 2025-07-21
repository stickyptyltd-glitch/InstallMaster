import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Plus, Bot, Settings, Trash2, Monitor, Smartphone, Apple, Package, Play, Pause, RotateCcw } from 'lucide-react';
import { type InstallationAgent, type InstallationJob } from '@shared/schema';

interface CreateAgentData {
  name: string;
  platform: string;
  capabilities: string[];
  isActive: boolean;
  configuration: Record<string, any>;
}

interface CreateJobData {
  agentId: string;
  deviceId: number;
  packageName: string;
  packageVersion?: string;
  platform: string;
  installationType: string;
  priority: number;
  retryCount: number;
  metadata: Record<string, any>;
}

const platformIcons = {
  windows: Monitor,
  macos: Apple,
  linux: Monitor,
  android: Smartphone,
  ios: Smartphone,
};

export function InstallationAgents() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<InstallationAgent | null>(null);
  const [agentFormData, setAgentFormData] = useState<CreateAgentData>({
    name: '',
    platform: '',
    capabilities: [],
    isActive: true,
    configuration: {},
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch installation agents
  const { data: agents = [], isLoading: agentsLoading } = useQuery({
    queryKey: ['/api/installation-agents'],
  });

  // Fetch installation jobs
  const { data: jobs = [], isLoading: jobsLoading } = useQuery({
    queryKey: ['/api/installation-jobs'],
  });

  // Fetch devices for job creation
  const { data: devices = [] } = useQuery({
    queryKey: ['/api/devices'],
  });

  // Create agent mutation
  const createAgentMutation = useMutation({
    mutationFn: async (data: CreateAgentData) => {
      const response = await fetch('/api/installation-agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error(await response.text());
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/installation-agents'] });
      setIsCreateDialogOpen(false);
      setAgentFormData({
        name: '',
        platform: '',
        capabilities: [],
        isActive: true,
        configuration: {},
      });
      toast({
        title: "Success",
        description: "Installation agent created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create agent: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Update agent mutation
  const updateAgentMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const response = await fetch(`/api/installation-agents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error(await response.text());
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/installation-agents'] });
      toast({
        title: "Success",
        description: "Agent updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update agent: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Delete agent mutation
  const deleteAgentMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/installation-agents/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error(await response.text());
      return response.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/installation-agents'] });
      toast({
        title: "Success",
        description: "Agent deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete agent: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Create installation job mutation
  const createJobMutation = useMutation({
    mutationFn: async (data: CreateJobData) => {
      const response = await fetch('/api/installation-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error(await response.text());
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/installation-jobs'] });
      toast({
        title: "Success",
        description: "Installation job created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create job: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleCreateAgent = () => {
    if (!agentFormData.name || !agentFormData.platform) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    createAgentMutation.mutate(agentFormData);
  };

  const handleToggleAgent = (agent: any) => {
    updateAgentMutation.mutate({
      id: agent.id,
      updates: { status: agent.status === 'active' ? 'inactive' : 'active' },
    });
  };

  const handleDeleteAgent = (agentId: string) => {
    if (confirm('Are you sure you want to delete this agent?')) {
      deleteAgentMutation.mutate(agentId);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-gray-500';
      case 'error': return 'bg-red-500';
      case 'installing': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getJobStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'running': return 'bg-blue-500';
      case 'queued': return 'bg-yellow-500';
      case 'failed': return 'bg-red-500';
      case 'cancelled': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  if (agentsLoading || jobsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading installation agents...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Installation Agents</h2>
          <p className="text-gray-600 dark:text-gray-400">Autonomous software installation across all platforms</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Create Agent
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Installation Agent</DialogTitle>
              <DialogDescription>
                Configure a new autonomous installation agent for a specific platform
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Agent Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Windows Package Manager"
                  value={agentFormData.name}
                  onChange={(e) => setAgentFormData(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="platform">Platform</Label>
                <Select value={agentFormData.platform} onValueChange={(value) => setAgentFormData(prev => ({ ...prev, platform: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="windows">Windows</SelectItem>
                    <SelectItem value="macos">macOS</SelectItem>
                    <SelectItem value="linux">Linux</SelectItem>
                    <SelectItem value="android">Android</SelectItem>
                    <SelectItem value="ios">iOS</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-2">
                <Label htmlFor="capabilities">Capabilities</Label>
                <Textarea
                  id="capabilities"
                  placeholder="package_management, dependency_resolution, automatic_updates, rollback"
                  value={agentFormData.capabilities.join(', ')}
                  onChange={(e) => setAgentFormData(prev => ({ 
                    ...prev, 
                    capabilities: e.target.value.split(',').map(cap => cap.trim()).filter(Boolean)
                  }))}
                />
              </div>
              <div className="col-span-2 flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={agentFormData.isActive}
                  onCheckedChange={(checked) => setAgentFormData(prev => ({ ...prev, isActive: checked }))}
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateAgent} disabled={createAgentMutation.isPending}>
                {createAgentMutation.isPending ? 'Creating...' : 'Create Agent'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Bot className="h-8 w-8 text-blue-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Agents</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{(agents as any[]).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Play className="h-8 w-8 text-green-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Agents</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {(agents as any[]).filter((agent: any) => agent.status === 'active').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Package className="h-8 w-8 text-purple-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Running Jobs</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {(jobs as any[]).filter((job: any) => job.status === 'running').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <RotateCcw className="h-8 w-8 text-orange-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Queued Jobs</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {(jobs as any[]).filter((job: any) => job.status === 'queued').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Agents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(agents as any[]).map((agent: any) => {
          const PlatformIcon = platformIcons[agent.platform as keyof typeof platformIcons] || Monitor;
          const agentJobs = (jobs as any[]).filter((job: any) => job.agentId === agent.id);
          
          return (
            <Card key={agent.id} className="relative">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <PlatformIcon className="h-8 w-8 text-blue-500" />
                    <div>
                      <CardTitle className="text-lg">{agent.name}</CardTitle>
                      <CardDescription>{agent.platform}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${agent.status === 'active' ? 'bg-green-500' : 'bg-gray-500'}`}></div>
                    <Badge variant={agent.status === 'active' ? 'default' : 'secondary'}>
                      {agent.status === 'active' ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Capabilities</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(Array.isArray(agent.capabilities) ? agent.capabilities : []).map((capability: any, index: number) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {capability}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Jobs</p>
                    <div className="flex space-x-2 mt-1">
                      <span className="text-sm text-green-600 dark:text-green-400">
                        ✓ {agentJobs.filter(job => job.status === 'completed').length}
                      </span>
                      <span className="text-sm text-blue-600 dark:text-blue-400">
                        ▶ {agentJobs.filter(job => job.status === 'running').length}
                      </span>
                      <span className="text-sm text-yellow-600 dark:text-yellow-400">
                        ⏳ {agentJobs.filter(job => job.status === 'queued').length}
                      </span>
                      <span className="text-sm text-red-600 dark:text-red-400">
                        ✗ {agentJobs.filter(job => job.status === 'failed').length}
                      </span>
                    </div>
                  </div>
                  {agent.lastActivity && (
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Last active: {new Date(agent.lastActivity).toLocaleString()}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleToggleAgent(agent)}
                  disabled={updateAgentMutation.isPending}
                >
                  {agent.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedAgent(agent)}
                >
                  <Settings className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDeleteAgent(agent.id)}
                  disabled={deleteAgentMutation.isPending}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Recent Jobs */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Installation Jobs</CardTitle>
          <CardDescription>Latest automated software installations</CardDescription>
        </CardHeader>
        <CardContent>
          {(jobs as any[]).length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">
              No installation jobs yet. Create an agent to start automating software installations.
            </p>
          ) : (
            <div className="space-y-4">
              {(jobs as any[]).slice(0, 10).map((job: any) => {
                const agent = (agents as any[]).find((a: any) => a.id === job.agentId);
                const device = (devices as any[]).find((d: any) => d.id === job.deviceId);
                
                return (
                  <div key={job.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <Package className="h-8 w-8 text-purple-500" />
                      <div>
                        <h3 className="font-medium">{job.packageName}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {device?.name} • {agent?.name}
                        </p>
                        {job.metadata?.version && (
                          <p className="text-xs text-gray-400">v{job.metadata.version}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <Badge className={`${getJobStatusColor(job.status)} text-white`}>
                          {job.status}
                        </Badge>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {job.progress}% complete
                        </p>
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : 'N/A'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}