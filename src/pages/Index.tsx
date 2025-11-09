import { IDE_LABELS } from "@/constants/ides";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectDialog } from "@/components/ProjectDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Project } from "@/types/project";
import { LayoutGrid, Moon, Plus, RefreshCcw, Search, Sun } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "clarity-deck-projects";

const Index = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [scanningProjects, setScanningProjects] = useState<
    Record<string, boolean>
  >({});
  const [autoScanOnLaunch, setAutoScanOnLaunch] = useState(false);
  const AUTO_SCAN_KEY = "clarity-deck-auto-scan";
  const { toast } = useToast();

  // Load projects from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      setProjects(
        parsed.map((p: any) => ({ ...p, createdAt: new Date(p.createdAt) }))
      );
    }
    const autoScanPref = localStorage.getItem(AUTO_SCAN_KEY);
    if (autoScanPref) {
      setAutoScanOnLaunch(autoScanPref === "true");
    }
  }, []);

  // Save projects to localStorage
  useEffect(() => {
    if (projects.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    }
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(AUTO_SCAN_KEY, autoScanOnLaunch.toString());
  }, [autoScanOnLaunch]);

  // Filter projects based on search
  useEffect(() => {
    const query = searchQuery.toLowerCase();
    const filtered = projects.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.tags.some((t) => t.toLowerCase().includes(query))
    );
    setFilteredProjects(filtered);
  }, [projects, searchQuery]);

  // Dark mode toggle
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  const handleSaveProject = (projectData: Partial<Project>) => {
    if (projectData.id) {
      // Edit existing
      setProjects(
        projects.map((p) =>
          p.id === projectData.id ? ({ ...p, ...projectData } as Project) : p
        )
      );
      toast({
        title: "Project updated",
        description: "Your changes have been saved.",
      });
    } else {
      // Create new
      const newProject: Project = {
        id: Date.now().toString(),
        name: projectData.name!,
        description: projectData.description!,
        tags: projectData.tags || [],
        path: projectData.path!,
        pinned: false,
        createdAt: new Date(),
        preferredIde: projectData.preferredIde || "vscode",
      };
      setProjects([...projects, newProject]);
      toast({
        title: "Project created",
        description: `${newProject.name} has been added.`,
      });
    }
    setEditingProject(null);
  };

  const handleDeleteProject = (id: string) => {
    const project = projects.find((p) => p.id === id);
    setProjects(projects.filter((p) => p.id !== id));
    toast({
      title: "Project deleted",
      description: `${project?.name} has been removed.`,
      variant: "destructive",
    });
  };

  const handleTogglePin = (id: string) => {
    setProjects(
      projects.map((p) => (p.id === id ? { ...p, pinned: !p.pinned } : p))
    );
    const project = projects.find((p) => p.id === id);
    toast({
      title: project?.pinned ? "Project unpinned" : "Project pinned",
      description: project?.pinned
        ? `${project.name} unpinned from top.`
        : `${project?.name} pinned to top.`,
    });
  };

  const handleOpenProject = async (project: Project) => {
    const path = project.path;
    const ide = project.preferredIde ?? "vscode";
    const ideLabel = IDE_LABELS[ide] ?? ide.toUpperCase();

    if (!path) return;

    if (typeof window !== "undefined" && window.clarityDeck?.openIDE) {
      toast({
        title: `Opening ${ideLabel}`,
        description: `Launching ${ideLabel} for: ${path}`,
      });
      try {
        const result = await window.clarityDeck.openIDE({ ide, projectPath: path });
        if (result?.tried) {
          console.log("[ClarityDeck][IDE] tried:", result.tried);
        }
        if (!result?.success) {
          toast({
            title: `Failed to open ${ideLabel}`,
            description: result?.error ?? "Unknown error",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Failed to open IDE:", error);
        toast({
          title: `Failed to open ${ideLabel}`,
          description: error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: `Opening ${ideLabel} (simulated)`,
        description: `Launching ${ideLabel} for: ${path}`,
      });
      console.log(`Opening ${ideLabel} at:`, path);
    }
  };

  const handleNewProject = () => {
    setEditingProject(null);
    setDialogOpen(true);
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setDialogOpen(true);
  };

  const handleScanProject = useCallback(
    async (projectId: string) => {
      const project = projects.find((p) => p.id === projectId);
      if (!project) return;

      if (!window.clarityDeck?.scanProject) {
        toast({
          title: "Not available",
          description: "Project scanning is only supported in the desktop app.",
          variant: "destructive",
        });
        return;
      }

      setScanningProjects((prev) => ({ ...prev, [projectId]: true }));
      try {
        const result = await window.clarityDeck.scanProject(project.path);
        if (result?.success && result.status) {
          setProjects((prev) =>
            prev.map((p) =>
              p.id === projectId ? { ...p, status: result.status } : p
            )
          );
          toast({
            title: "Scan complete",
            description: `${project.name} 상태 정보를 업데이트했습니다.`,
          });
        } else {
          toast({
            title: "Scan failed",
            description: result?.error ?? "Unknown error",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Failed to scan project:", error);
        toast({
          title: "Scan failed",
          description:
            error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        });
      } finally {
        setScanningProjects((prev) => {
          const { [projectId]: _omit, ...rest } = prev;
          return rest;
        });
      }
    },
    [projects, toast]
  );

  const scanAllProjects = useCallback(async () => {
    if (!window.clarityDeck?.scanProject) {
      toast({
        title: "Not available",
        description: "Project scanning is only supported in the desktop app.",
        variant: "destructive",
      });
      return;
    }
    toast({
      title: "Scanning all projects",
      description: "모든 프로젝트 상태를 순차적으로 갱신합니다.",
    });
    for (const project of projects) {
      // eslint-disable-next-line no-await-in-loop
      await handleScanProject(project.id);
    }
    toast({
      title: "Scan complete",
      description: "모든 프로젝트 상태를 최신으로 유지했습니다.",
    });
  }, [handleScanProject, projects, toast]);

  const autoScanRanRef = useRef(false);
  useEffect(() => {
    if (autoScanOnLaunch && projects.length > 0 && !autoScanRanRef.current) {
      autoScanRanRef.current = true;
      scanAllProjects();
    } else if (!autoScanOnLaunch) {
      autoScanRanRef.current = false;
    }
  }, [autoScanOnLaunch, projects.length, scanAllProjects]);

  // Sort: pinned first, then by creation date
  const sortedProjects = [...filteredProjects].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  return (
    <div className='min-h-screen bg-[image:var(--gradient-bg)] transition-colors duration-300'>
      {/* Header */}
      <header className='border-b border-border/50 bg-background/50 backdrop-blur-md sticky top-0 z-10'>
        <div className='container mx-auto px-6 py-4'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-3'>
              <div className='flex items-center gap-2'>
                <div className='w-8 h-8 rounded-lg bg-primary flex items-center justify-center'>
                  <LayoutGrid className='h-5 w-5 text-primary-foreground' />
                </div>
                <h1 className='text-2xl font-bold text-foreground'>
                  Clarity Deck
                </h1>
              </div>
              <span className='text-sm text-muted-foreground ml-2'>
                {projects.length}{" "}
                {projects.length === 1 ? "project" : "projects"}
              </span>
            </div>

            <div className='flex items-center gap-3'>
              {/* Search */}
              <div className='relative w-80'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground' />
                <Input
                  placeholder='Search projects...'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className='pl-10 bg-background/80 border-border/50'
                />
              </div>

              {/* Theme Toggle & Auto Scan */}
              <div className='flex items-center gap-2'>
                <label className='flex items-center gap-1 text-xs text-muted-foreground'>
                  <input
                    type='checkbox'
                    checked={autoScanOnLaunch}
                    onChange={(e) => setAutoScanOnLaunch(e.target.checked)}
                  />
                  시작 시 전체 스캔
                </label>
                <Button
                  variant='outline'
                  size='icon'
                  onClick={() => setDarkMode(!darkMode)}
                  className='hover:bg-accent/10'>
                  {darkMode ? (
                    <Sun className='h-5 w-5' />
                  ) : (
                    <Moon className='h-5 w-5' />
                  )}
                </Button>
                <Button
                  variant='outline'
                  size='icon'
                  onClick={scanAllProjects}
                  className='hover:bg-accent/10'>
                  <RefreshCcw className='h-4 w-4' />
                </Button>
              </div>

              {/* New Project */}
              <Button
                onClick={handleNewProject}
                className='bg-primary hover:bg-primary/90 text-primary-foreground'>
                <Plus className='h-4 w-4 mr-2' />
                New Project
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className='container mx-auto px-6 py-8'>
        {sortedProjects.length === 0 ? (
          <div className='flex flex-col items-center justify-center min-h-[60vh] text-center'>
            <div className='w-20 h-20 rounded-2xl bg-muted/50 flex items-center justify-center mb-6'>
              <LayoutGrid className='h-10 w-10 text-muted-foreground' />
            </div>
            <h2 className='text-2xl font-semibold text-foreground mb-2'>
              {searchQuery ? "No projects found" : "No projects yet"}
            </h2>
            <p className='text-muted-foreground mb-6 max-w-md'>
              {searchQuery
                ? "Try adjusting your search query"
                : "Dashboard for programmers to organize the multiple projects they may have"}
            </p>
            {!searchQuery && (
              <Button
                onClick={handleNewProject}
                className='bg-primary hover:bg-primary/90'>
                <Plus className='h-4 w-4 mr-2' />
                Create Your First Project
              </Button>
            )}
          </div>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
            {sortedProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onEdit={handleEditProject}
                onDelete={handleDeleteProject}
                onTogglePin={handleTogglePin}
                onOpenProject={handleOpenProject}
                onScanProject={handleScanProject}
                scanning={Boolean(scanningProjects[project.id])}
              />
            ))}
          </div>
        )}
      </main>

      {/* Project Dialog */}
      <ProjectDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditingProject(null);
        }}
        onSave={handleSaveProject}
        project={editingProject}
      />
    </div>
  );
};

export default Index;
