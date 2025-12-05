import { IDE_LABELS } from "@/constants/ides";
import { ProjectCard } from "@/components/ProjectCard";
import { SortableProjectCard } from "@/components/SortableProjectCard";
import { ProjectDialog } from "@/components/ProjectDialog";
import { ScriptDialog } from "@/components/ScriptDialog";
import { GitDialog } from "@/components/GitDialog";
import { HelpDialog } from "@/components/HelpDialog";
import { FolderScanDialog } from "@/components/FolderScanDialog";
import { SettingsDialog, TrayClickAction } from "@/components/SettingsDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useLanguage, interpolate } from "@/contexts/LanguageContext";
import { Project, ProjectScript } from "@/types/project";
import clarityLogo from "@/assets/clarity-logo.svg";
import {
  FolderSearch,
  HelpCircle,
  LayoutGrid,
  List,
  Plus,
  RefreshCcw,
  Search,
  Settings,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { hasLocalStorageData, migrateToSQLite } from "@/utils/migration";

const Index = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [scriptDialogProject, setScriptDialogProject] = useState<Project | null>(null);
  const [gitDialogProject, setGitDialogProject] = useState<Project | null>(null);
  const [helpDialogOpen, setHelpDialogOpen] = useState(false);
  const [folderScanDialogOpen, setFolderScanDialogOpen] = useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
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
  const [trayClickAction, setTrayClickAction] = useState<TrayClickAction>("ide");
  const TRAY_CLICK_ACTION_KEY = "clarity-deck-tray-click-action";
  const [hideTerminal, setHideTerminal] = useState(false);
  const HIDE_TERMINAL_KEY = "hideTerminal";
  const [ideFallbackDialog, setIdeFallbackDialog] = useState<{
    open: boolean;
    projectPath: string;
    failedIde: string;
  }>({ open: false, projectPath: "", failedIde: "" });
  const { toast } = useToast();
  const { t } = useLanguage();
  const mainContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Load projects from SQLite (with localStorage migration)
  useEffect(() => {
    const loadProjects = async () => {
      // Check if migration is needed
      if (hasLocalStorageData()) {
        console.log("Migrating localStorage data to SQLite...");
        const result = await migrateToSQLite();
        if (result.success) {
          toast({
            title: t.toast.migrationComplete,
            description: interpolate(t.toast.migrationCompleteDesc, { count: result.count || 0 }),
          });
        } else {
          toast({
            title: t.toast.migrationFailed,
            description: result.error || t.toast.migrationFailed,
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

    const storedTrayAction = localStorage.getItem(TRAY_CLICK_ACTION_KEY);
    if (storedTrayAction === "ide" || storedTrayAction === "terminal" || storedTrayAction === "script") {
      setTrayClickAction(storedTrayAction);
    }

    // Load hideTerminal setting from DB
    const loadHideTerminal = async () => {
      if (window.clarityDeck?.settings?.get) {
        const result = await window.clarityDeck.settings.get({ key: HIDE_TERMINAL_KEY, defaultValue: false });
        if (result.success) {
          setHideTerminal(Boolean(result.value));
        }
      }
    };
    loadHideTerminal();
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
        scripts: p.scripts ?? [],
      }));

    window.clarityDeck.updateProjects(summary, trayClickAction, hideTerminal);
  }, [projects, trayClickAction, hideTerminal]);

  useEffect(() => {
    localStorage.setItem(AUTO_SCAN_KEY, autoScanOnLaunch.toString());
  }, [autoScanOnLaunch]);

  useEffect(() => {
    localStorage.setItem(VIEW_MODE_KEY, viewMode);
  }, [viewMode]);

  useEffect(() => {
    localStorage.setItem(TRAY_CLICK_ACTION_KEY, trayClickAction);
  }, [trayClickAction]);

  const handleHideTerminalChange = async (hide: boolean) => {
    setHideTerminal(hide);
    if (window.clarityDeck?.settings?.set) {
      await window.clarityDeck.settings.set({ key: HIDE_TERMINAL_KEY, value: hide });
    }
  };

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
          title: t.toast.projectUpdated,
          description: t.toast.projectUpdatedDesc,
        });
      } else {
        toast({
          title: t.toast.updateFailed,
          description: result.error || t.toast.unknownError,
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
          title: t.toast.projectCreated,
          description: interpolate(t.toast.projectCreatedDesc, { name: newProject.name }),
        });
      } else {
        toast({
          title: t.toast.createFailed,
          description: result.error || t.toast.unknownError,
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
        title: t.toast.projectDeleted,
        description: interpolate(t.toast.projectDeletedDesc, { name: project?.name || "" }),
      });
    } else {
      toast({
        title: t.toast.deleteFailed,
        description: result.error || t.toast.unknownError,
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
        title: newPinnedState ? t.toast.projectPinned : t.toast.projectUnpinned,
        description: newPinnedState
          ? interpolate(t.toast.projectPinnedDesc, { name: project.name })
          : interpolate(t.toast.projectUnpinnedDesc, { name: project.name }),
      });
    } else {
      toast({
        title: t.toast.updateFailed,
        description: result.error || t.toast.unknownError,
        variant: "destructive",
      });
    }
  };

  const handleOpenProject = async (project: Project, overrideIde?: string) => {
    const path = project.path;
    const ide = overrideIde ?? project.preferredIde ?? "vscode";
    const ideLabel = IDE_LABELS[ide] ?? ide.toUpperCase();

    if (!path) return;

    if (typeof window !== "undefined" && window.clarityDeck?.openIDE) {
      toast({
        title: interpolate(t.toast.openingIde, { ide: ideLabel }),
        description: interpolate(t.toast.openingIdeDesc, { ide: ideLabel, path }),
      });
      try {
        const result = await window.clarityDeck.openIDE({ ide, projectPath: path });
        if (result?.tried) {
          console.log("[ClarityDeck][IDE] tried:", result.tried);
        }
        if (!result?.success) {
          // If IDE failed and it's not VS Code, offer fallback
          if (ide !== "vscode") {
            setIdeFallbackDialog({
              open: true,
              projectPath: path,
              failedIde: ideLabel,
            });
          } else {
            toast({
              title: interpolate(t.toast.openIdeFailed, { ide: ideLabel }),
              description: result?.error ?? t.toast.unknownError,
              variant: "destructive",
            });
          }
        }
      } catch (error) {
        console.error("Failed to open IDE:", error);
        // If IDE failed and it's not VS Code, offer fallback
        if (ide !== "vscode") {
          setIdeFallbackDialog({
            open: true,
            projectPath: path,
            failedIde: ideLabel,
          });
        } else {
          toast({
            title: interpolate(t.toast.openIdeFailed, { ide: ideLabel }),
            description: error instanceof Error ? error.message : t.toast.unknownError,
            variant: "destructive",
          });
        }
      }
    } else {
      toast({
        title: interpolate(t.toast.openingIde, { ide: ideLabel }),
        description: interpolate(t.toast.openingIdeDesc, { ide: ideLabel, path }),
      });
      console.log(`Opening ${ideLabel} at:`, path);
    }
  };

  // Handle IDE fallback to VS Code
  const handleIdeFallback = async () => {
    const { projectPath } = ideFallbackDialog;
    setIdeFallbackDialog({ open: false, projectPath: "", failedIde: "" });

    if (!projectPath || !window.clarityDeck?.openIDE) return;

    toast({
      title: interpolate(t.toast.openingIde, { ide: "VS Code" }),
      description: interpolate(t.toast.openingIdeDesc, { ide: "VS Code", path: projectPath }),
    });

    try {
      const result = await window.clarityDeck.openIDE({ ide: "vscode", projectPath });
      if (!result?.success) {
        toast({
          title: interpolate(t.toast.openIdeFailed, { ide: "VS Code" }),
          description: result?.error ?? t.toast.unknownError,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: interpolate(t.toast.openIdeFailed, { ide: "VS Code" }),
        description: error instanceof Error ? error.message : t.toast.unknownError,
        variant: "destructive",
      });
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
          title: t.toast.notAvailable,
          description: t.toast.notAvailableDesc,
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
            title: t.toast.scanComplete,
            description: interpolate(t.toast.scanCompleteDesc, { name: project.name }),
          });
        } else {
          toast({
            title: t.toast.scanFailed,
            description: result?.error ?? t.toast.unknownError,
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Failed to scan project:", error);
        toast({
          title: t.toast.scanFailed,
          description:
            error instanceof Error ? error.message : t.toast.unknownError,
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
        title: t.toast.notAvailable,
        description: t.toast.notAvailableDesc,
        variant: "destructive",
      });
      return;
    }
    toast({
      title: t.toast.scanAllStart,
      description: t.toast.scanAllStartDesc,
    });
    for (const project of projects) {
      // eslint-disable-next-line no-await-in-loop
      await handleScanProject(project.id);
    }
    toast({
      title: t.toast.scanAllComplete,
      description: t.toast.scanAllCompleteDesc,
    });
  }, [handleScanProject, projects, toast, t]);

  const autoScanRanRef = useRef(false);
  useEffect(() => {
    if (autoScanOnLaunch && projects.length > 0 && !autoScanRanRef.current) {
      autoScanRanRef.current = true;
      scanAllProjects();
    } else if (!autoScanOnLaunch) {
      autoScanRanRef.current = false;
    }
  }, [autoScanOnLaunch, projects.length, scanAllProjects]);

  // Sort: pinned first, then by sortOrder, then by creation date
  const sortedProjects = [...filteredProjects].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    // Within same pinned status, sort by sortOrder first
    const orderA = a.sortOrder ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.sortOrder ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    // If sortOrder is the same, sort by creation date (newest first)
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  // Handle drag end for reordering projects
  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;

      if (over && active.id !== over.id) {
        const oldIndex = sortedProjects.findIndex((p) => p.id === active.id);
        const newIndex = sortedProjects.findIndex((p) => p.id === over.id);

        if (oldIndex !== -1 && newIndex !== -1) {
          const newProjectsOrder = arrayMove(sortedProjects, oldIndex, newIndex);

          // Update local state immediately for responsiveness
          setProjects((prev) => {
            // Create a map of new sort orders
            const orderMap = new Map<string, number>();
            newProjectsOrder.forEach((p, idx) => orderMap.set(p.id, idx));

            // Update sortOrder for all projects
            return prev.map((p) => ({
              ...p,
              sortOrder: orderMap.get(p.id) ?? p.sortOrder,
            }));
          });

          // Save new order to database
          const orders = newProjectsOrder.map((p, index) => ({
            id: p.id,
            sortOrder: index,
          }));

          try {
            await window.clarityDeck?.updateProjectsOrder(orders);
          } catch (error) {
            console.error("Failed to save project order:", error);
          }
        }
      }
    },
    [sortedProjects]
  );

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
        title: t.toast.openingTerminal,
        description: interpolate(t.toast.openingTerminalDesc, { path }),
      });
      try {
        const result = await window.clarityDeck.openTerminal(path);
        if (!result?.success) {
          toast({
            title: t.toast.openTerminalFailed,
            description: result?.error ?? t.toast.unknownError,
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Failed to open terminal:", error);
        toast({
          title: t.toast.openTerminalFailed,
          description:
            error instanceof Error ? error.message : t.toast.unknownError,
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: t.toast.openingTerminal,
        description: interpolate(t.toast.openingTerminalDesc, { path }),
      });
      console.log("Opening terminal at:", path);
    }
  };

  const handleOpenScriptDialog = (project: Project) => {
    setScriptDialogProject(project);
  };

  const handleSaveScripts = async (projectId: string, scripts: ProjectScript[]) => {
    // Update local state
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, scripts } : p))
    );

    // Update in database
    if (window.clarityDeck?.updateProject) {
      await window.clarityDeck.updateProject({
        id: projectId,
        updates: { scripts },
      });
    }

    // Update scriptDialogProject if it's the same project
    setScriptDialogProject((prev) =>
      prev?.id === projectId ? { ...prev, scripts } : prev
    );
  };

  const handleRunScript = async (project: Project, script: ProjectScript) => {
    const path = project.path;
    if (!path) return;

    // Use script's workingDirectory if specified, otherwise use project path
    const workingDir = script.workingDirectory || path;

    if (typeof window !== "undefined" && window.clarityDeck?.runScript) {
      toast({
        title: interpolate(t.toast.runningScript, { name: script.name }),
        description: interpolate(t.toast.runningScriptDesc, { command: script.command }),
      });
      try {
        const result = await window.clarityDeck.runScript({
          projectPath: workingDir,
          script: script.command,
          hideTerminal,
          scriptName: script.name,
          projectName: project.name,
        });
        if (!result?.success) {
          toast({
            title: interpolate(t.toast.runScriptFailed, { name: script.name }),
            description: result?.error ?? t.toast.unknownError,
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Failed to run script:", error);
        toast({
          title: interpolate(t.toast.runScriptFailed, { name: script.name }),
          description:
            error instanceof Error ? error.message : t.toast.unknownError,
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: interpolate(t.toast.runningScript, { name: script.name }),
        description: interpolate(t.toast.runningScriptDesc, { command: script.command }),
      });
      console.log(`Running script "${script.command}" in:`, path);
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
          title: t.toast.autoLaunchNotSupported,
          description: t.toast.autoLaunchNotSupportedDesc,
          variant: "destructive",
        });
        return;
      }
      setAutoLaunchEnabled(result.enabled);
      toast({
        title: t.toast.autoLaunchUpdated,
        description: result.enabled
          ? t.toast.autoLaunchEnabledDesc
          : t.toast.autoLaunchDisabledDesc,
      });
    } catch (error) {
      console.error("Failed to update auto-launch:", error);
      setAutoLaunchEnabled((prev) => !prev);
      toast({
        title: t.toast.autoLaunchFailed,
        description:
          error instanceof Error ? error.message : t.toast.unknownError,
        variant: "destructive",
      });
    }
  };

  const handleImportScannedProjects = async (
    scannedProjects: Array<{
      path: string;
      name: string;
      description: string;
      tags: string[];
      framework?: string;
    }>
  ) => {
    if (!window.clarityDeck?.batchCreateProjects) {
      // Fallback: create one by one
      for (const scanned of scannedProjects) {
        const newProject: Project = {
          id: Date.now().toString() + Math.random().toString(36).slice(2),
          name: scanned.name || "Unnamed Project",
          description: scanned.description || "",
          tags: Array.isArray(scanned.tags) ? scanned.tags : [],
          path: scanned.path,
          pinned: false,
          createdAt: new Date(),
          preferredIde: "vscode",
        };
        await handleSaveProject(newProject);
      }
      return;
    }

    const projectsToCreate: Project[] = scannedProjects.map((scanned) => ({
      id: Date.now().toString() + Math.random().toString(36).slice(2),
      name: scanned.name || "Unnamed Project",
      description: scanned.description || "",
      tags: Array.isArray(scanned.tags) ? scanned.tags : [],
      path: scanned.path,
      pinned: false,
      createdAt: new Date(),
      preferredIde: "vscode",
    }));

    try {
      const result = await window.clarityDeck.batchCreateProjects(projectsToCreate);
      if (result.success) {
        setProjects((prev) => [...prev, ...projectsToCreate]);
        toast({
          title: t.toast.importSuccess,
          description: interpolate(t.toast.importSuccessDesc, { count: result.created }),
        });
      } else {
        toast({
          title: t.toast.importFailed,
          description: result.error || t.toast.importFailedDesc,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: t.toast.importFailed,
        description: error instanceof Error ? error.message : t.toast.unknownError,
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
                {projects.length} {t.app.projects}
              </span>
            </div>

            <div className='flex items-center gap-3'>
              {/* Search */}
              <div className='relative w-80'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground' />
                <Input
                  placeholder={t.header.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  ref={searchInputRef}
                  className='pl-10 bg-background/80 border-border/50'
                />
              </div>

              {/* View Mode & Actions */}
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

                <Button
                  variant='outline'
                  size='icon'
                  onClick={scanAllProjects}
                  className='hover:bg-accent/10'
                  title={t.header.scanAll}>
                  <RefreshCcw className='h-4 w-4' />
                </Button>
                <Button
                  variant='outline'
                  size='icon'
                  onClick={() => setHelpDialogOpen(true)}
                  className='hover:bg-accent/10'
                  title={t.header.help}>
                  <HelpCircle className='h-4 w-4' />
                </Button>
                <Button
                  variant='outline'
                  size='icon'
                  onClick={() => setSettingsDialogOpen(true)}
                  className='hover:bg-accent/10'
                  title={t.header.settings}>
                  <Settings className='h-4 w-4' />
                </Button>
              </div>

              {/* Scan & New Project */}
              <Button
                variant='outline'
                onClick={() => setFolderScanDialogOpen(true)}
                className='hover:bg-accent/10'
                title={t.folderScan.title}>
                <FolderSearch className='h-4 w-4 mr-2' />
                {t.header.scan}
              </Button>
              <Button
                onClick={handleNewProject}
                className='bg-primary hover:bg-primary/90 text-primary-foreground'>
                <Plus className='h-4 w-4 mr-2' />
                {t.header.newProject}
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
              {searchQuery ? t.empty.noProjectsFound : t.empty.noProjects}
            </h2>
            <p className='text-muted-foreground mb-6 max-w-md'>
              {searchQuery
                ? t.empty.adjustSearch
                : t.empty.description}
            </p>
            {!searchQuery && (
              <Button
                onClick={handleNewProject}
                className='bg-primary hover:bg-primary/90'>
                <Plus className='h-4 w-4 mr-2' />
                {t.empty.createFirst}
              </Button>
            )}
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sortedProjects.map((p) => p.id)}
              strategy={rectSortingStrategy}
            >
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                    : "flex flex-col gap-3"
                }>
                {sortedProjects.map((project, index) => (
                  <SortableProjectCard
                    key={project.id}
                    project={project}
                    onEdit={handleEditProject}
                    onDelete={handleDeleteProject}
                    onTogglePin={handleTogglePin}
                    onOpenProject={handleOpenProject}
                    onScanProject={handleScanProject}
                    onOpenTerminal={handleOpenTerminal}
                    onOpenScriptDialog={handleOpenScriptDialog}
                    onOpenGitDialog={(p) => setGitDialogProject(p)}
                    selected={index === selectedIndex}
                    scanning={Boolean(scanningProjects[project.id])}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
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

      {/* Script Dialog */}
      <ScriptDialog
        open={scriptDialogProject !== null}
        onClose={() => setScriptDialogProject(null)}
        project={scriptDialogProject}
        onSaveScripts={handleSaveScripts}
        onRunScript={handleRunScript}
      />

      {/* Git Dialog */}
      <GitDialog
        open={gitDialogProject !== null}
        onClose={() => setGitDialogProject(null)}
        project={gitDialogProject}
      />

      {/* Help Dialog */}
      <HelpDialog
        open={helpDialogOpen}
        onClose={() => setHelpDialogOpen(false)}
      />

      {/* Folder Scan Dialog */}
      <FolderScanDialog
        open={folderScanDialogOpen}
        onClose={() => setFolderScanDialogOpen(false)}
        onImportProjects={handleImportScannedProjects}
        existingPaths={projects.map((p) => p.path)}
      />

      {/* Settings Dialog */}
      <SettingsDialog
        open={settingsDialogOpen}
        onClose={() => setSettingsDialogOpen(false)}
        darkMode={darkMode}
        onDarkModeChange={setDarkMode}
        autoScanOnLaunch={autoScanOnLaunch}
        onAutoScanChange={setAutoScanOnLaunch}
        trayClickAction={trayClickAction}
        onTrayClickActionChange={setTrayClickAction}
        hideTerminal={hideTerminal}
        onHideTerminalChange={handleHideTerminalChange}
      />

      {/* IDE Fallback Dialog */}
      <Dialog
        open={ideFallbackDialog.open}
        onOpenChange={(open) =>
          !open && setIdeFallbackDialog({ open: false, projectPath: "", failedIde: "" })
        }
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {interpolate(t.toast.ideNotFound, { ide: ideFallbackDialog.failedIde })}
            </DialogTitle>
            <DialogDescription>
              {interpolate(t.toast.ideNotFoundDesc, { ide: ideFallbackDialog.failedIde })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIdeFallbackDialog({ open: false, projectPath: "", failedIde: "" })}
            >
              {t.toast.cancel}
            </Button>
            <Button onClick={handleIdeFallback}>
              {t.toast.openWithVscode}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Index;
