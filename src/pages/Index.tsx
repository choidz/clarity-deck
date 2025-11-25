import { IDE_LABELS } from "@/constants/ides";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectDialog } from "@/components/ProjectDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Project } from "@/types/project";
import clarityLogo from "@/assets/clarity-logo.svg";
import {
  LayoutGrid,
  List,
  Moon,
  Plus,
  RefreshCcw,
  Search,
  Sun,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { hasLocalStorageData, migrateToSQLite } from "@/utils/migration";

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
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const VIEW_MODE_KEY = "clarity-deck-view-mode";
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [autoLaunchSupported, setAutoLaunchSupported] = useState(false);
  const [autoLaunchEnabled, setAutoLaunchEnabled] = useState(false);
  const { toast } = useToast();
  const mainContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Load projects from SQLite (with localStorage migration)
  useEffect(() => {
    const loadProjects = async () => {
      // Check if migration is needed
      if (hasLocalStorageData()) {
        console.log("Migrating localStorage data to SQLite...");
        const result = await migrateToSQLite();
        if (result.success) {
          toast({
            title: "Migration complete",
            description: `${result.count} projects migrated to database.`,
          });
        } else {
          toast({
            title: "Migration failed",
            description: result.error || "Failed to migrate projects",
            variant: "destructive",
          });
        }
      }

      // Load projects from SQLite
      if (window.clarityDeck?.getProjects) {
        const result = await window.clarityDeck.getProjects();
        if (result.success && result.projects) {
          setProjects(
            result.projects.map((p) => ({
              ...p,
              createdAt: new Date(p.createdAt),
            }))
          );
        }
      }
    };

    loadProjects();

    const autoScanPref = localStorage.getItem(AUTO_SCAN_KEY);
    if (autoScanPref) {
      setAutoScanOnLaunch(autoScanPref === "true");
    }

    const storedViewMode = localStorage.getItem(VIEW_MODE_KEY);
    if (storedViewMode === "grid" || storedViewMode === "list") {
      setViewMode(storedViewMode);
    }
  }, [toast]);

  // No longer saving to localStorage - using SQLite instead

  useEffect(() => {
    if (typeof window === "undefined" || !window.clarityDeck?.updateProjects) {
      return;
    }

    const summary = [...projects]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        name: p.name,
        path: p.path,
        preferredIde: p.preferredIde ?? "vscode",
      }));

    window.clarityDeck.updateProjects(summary);
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(AUTO_SCAN_KEY, autoScanOnLaunch.toString());
  }, [autoScanOnLaunch]);

  useEffect(() => {
    localStorage.setItem(VIEW_MODE_KEY, viewMode);
  }, [viewMode]);

  useEffect(() => {
    const loadAutoLaunch = async () => {
      if (typeof window === "undefined" || !window.clarityDeck?.autoLaunch) {
        return;
      }
      try {
        const result = await window.clarityDeck.autoLaunch.getStatus();
        if (result.supported) {
          setAutoLaunchSupported(true);
          setAutoLaunchEnabled(result.enabled);
        } else {
          setAutoLaunchSupported(false);
        }
      } catch (error) {
        console.warn("Failed to load auto-launch status:", error);
      }
    };
    loadAutoLaunch();
  }, []);

  useEffect(() => {
    if (mainContainerRef.current) {
      mainContainerRef.current.focus();
    }
  }, []);

  // Filter projects based on search
  useEffect(() => {
    const query = searchQuery.toLowerCase();
    const filtered = projects.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.tags.some((t) => t.toLowerCase().includes(query)) ||
        (p.note && p.note.toLowerCase().includes(query))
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

  const handleSaveProject = async (projectData: Partial<Project>) => {
    if (!window.clarityDeck) return;

    if (projectData.id) {
      // Edit existing
      const result = await window.clarityDeck.updateProject({
        id: projectData.id,
        updates: projectData,
      });

      if (result.success) {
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
        toast({
          title: "Failed to update project",
          description: result.error || "Unknown error",
          variant: "destructive",
        });
      }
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
        note: projectData.note || "",
        devScript: projectData.devScript || undefined,
      };

      const result = await window.clarityDeck.createProject(newProject);

      if (result.success) {
        setProjects([...projects, newProject]);
        toast({
          title: "Project created",
          description: `${newProject.name} has been added.`,
        });
      } else {
        toast({
          title: "Failed to create project",
          description: result.error || "Unknown error",
          variant: "destructive",
        });
      }
    }
    setEditingProject(null);
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.clarityDeck) return;

    const project = projects.find((p) => p.id === id);
    const result = await window.clarityDeck.deleteProject(id);

    if (result.success) {
      setProjects(projects.filter((p) => p.id !== id));
      toast({
        title: "Project deleted",
        description: `${project?.name} has been removed.`,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Failed to delete project",
        description: result.error || "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleTogglePin = async (id: string) => {
    if (!window.clarityDeck) return;

    const project = projects.find((p) => p.id === id);
    if (!project) return;

    const newPinnedState = !project.pinned;
    const result = await window.clarityDeck.updateProject({
      id,
      updates: { pinned: newPinnedState },
    });

    if (result.success) {
      setProjects(
        projects.map((p) => (p.id === id ? { ...p, pinned: newPinnedState } : p))
      );
      toast({
        title: newPinnedState ? "Project pinned" : "Project unpinned",
        description: newPinnedState
          ? `${project.name} pinned to top.`
          : `${project.name} unpinned from top.`,
      });
    } else {
      toast({
        title: "Failed to update project",
        description: result.error || "Unknown error",
        variant: "destructive",
      });
    }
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
          // Update status in database
          await window.clarityDeck.updateProjectStatus({
            projectId,
            status: result.status,
          });

          // Update local state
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

  useEffect(() => {
    if (selectedIndex >= sortedProjects.length) {
      setSelectedIndex(sortedProjects.length > 0 ? sortedProjects.length - 1 : 0);
    }
  }, [selectedIndex, sortedProjects.length]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const tagName = target.tagName.toLowerCase();
    if (tagName === "input" || tagName === "textarea") {
      return;
    }

    if (e.key === "/") {
      e.preventDefault();
      searchInputRef.current?.focus();
      return;
    }

    if (!sortedProjects.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < sortedProjects.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : sortedProjects.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const project = sortedProjects[selectedIndex];
      if (project) {
        handleOpenProject(project);
      }
    } else if (e.key.toLowerCase() === "n") {
      e.preventDefault();
      handleNewProject();
    }
  };

  const handleOpenTerminal = async (project: Project) => {
    const path = project.path;
    if (!path) return;

    if (typeof window !== "undefined" && window.clarityDeck?.openTerminal) {
      toast({
        title: "Opening terminal",
        description: `Opening terminal at: ${path}`,
      });
      try {
        const result = await window.clarityDeck.openTerminal(path);
        if (!result?.success) {
          toast({
            title: "Failed to open terminal",
            description: result?.error ?? "Unknown error",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Failed to open terminal:", error);
        toast({
          title: "Failed to open terminal",
          description:
            error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Opening terminal (simulated)",
        description: `Opening terminal at: ${path}`,
      });
      console.log("Opening terminal at:", path);
    }
  };

  const handleRunDevScript = async (project: Project) => {
    const path = project.path;
    const script = project.devScript && project.devScript.trim().length > 0 ? project.devScript : "dev";
    if (!path) return;

    if (typeof window !== "undefined" && window.clarityDeck?.runScript) {
      toast({
        title: `Running "${script}" script`,
        description: `In project: ${path}`,
      });
      try {
        const result = await window.clarityDeck.runScript({
          projectPath: path,
          script,
        });
        if (!result?.success) {
          toast({
            title: `Failed to run "${script}"`,
            description: result?.error ?? "Unknown error",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Failed to run script:", error);
        toast({
          title: `Failed to run "${script}"`,
          description:
            error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: `Running "${script}" (simulated)`,
        description: `In project: ${path}`,
      });
      console.log(`Running script "${script}" in:`, path);
    }
  };

  const handleToggleAutoLaunch = async (enabled: boolean) => {
    if (typeof window === "undefined" || !window.clarityDeck?.autoLaunch) {
      return;
    }
    setAutoLaunchEnabled(enabled);
    try {
      const result = await window.clarityDeck.autoLaunch.setStatus(enabled);
      if (!result.supported) {
        setAutoLaunchSupported(false);
        setAutoLaunchEnabled(false);
        toast({
          title: "Auto launch not supported",
          description: "This platform does not support login auto-launch.",
          variant: "destructive",
        });
        return;
      }
      setAutoLaunchEnabled(result.enabled);
      toast({
        title: "Auto launch updated",
        description: result.enabled
          ? "ClarityDeck will start on login."
          : "ClarityDeck will not start on login.",
      });
    } catch (error) {
      console.error("Failed to update auto-launch:", error);
      setAutoLaunchEnabled((prev) => !prev);
      toast({
        title: "Failed to update auto launch",
        description:
          error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

    return (
      <div
        ref={mainContainerRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className='min-h-screen bg-[image:var(--gradient-bg)] transition-colors duration-300'>
      {/* Header */}
      <header className='border-b border-border/50 bg-background/50 backdrop-blur-md sticky top-0 z-10'>
        <div className='container mx-auto px-6 py-4'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-3'>
              <div className='flex items-center gap-2'>
                <div className='w-8 h-8 rounded-lg bg-primary/10 border border-primary/40 flex items-center justify-center'>
                  <img
                    src={clarityLogo}
                    alt='Clarity Deck logo'
                    className='w-6 h-6'
                  />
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
                  ref={searchInputRef}
                  className='pl-10 bg-background/80 border-border/50'
                />
              </div>

              {/* View Mode, Theme Toggle & Auto Scan */}
              <div className='flex items-center gap-2'>
                <div className='flex items-center gap-1 rounded-md border border-border/60 bg-background/60 p-0.5'>
                  <Button
                    type='button'
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size='icon'
                    className='h-8 w-8'
                    onClick={() => setViewMode("grid")}>
                    <LayoutGrid className='h-4 w-4' />
                  </Button>
                  <Button
                    type='button'
                    variant={viewMode === "list" ? "default" : "ghost"}
                    size='icon'
                    className='h-8 w-8'
                    onClick={() => setViewMode("list")}>
                    <List className='h-4 w-4' />
                  </Button>
                </div>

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
          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                : "flex flex-col gap-3"
            }>
            {sortedProjects.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                onEdit={handleEditProject}
                onDelete={handleDeleteProject}
                onTogglePin={handleTogglePin}
                onOpenProject={handleOpenProject}
                onScanProject={handleScanProject}
                 onOpenTerminal={handleOpenTerminal}
                 onRunDevScript={handleRunDevScript}
                 selected={index === selectedIndex}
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
