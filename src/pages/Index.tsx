import { ProjectCard } from "@/components/ProjectCard";
import { ProjectDialog } from "@/components/ProjectDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Project } from "@/types/project";
import { LayoutGrid, Moon, Plus, Search, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const STORAGE_KEY = "clarity-deck-projects";

const Index = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [darkMode, setDarkMode] = useState(false);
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
  }, []);

  // Save projects to localStorage
  useEffect(() => {
    if (projects.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    }
  }, [projects]);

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

  const handleOpenVSCode = async (path: string) => {
    if (!path) return;
    if (typeof window !== "undefined" && window.clarityDeck?.openVSCode) {
      toast({
        title: "Opening VS Code",
        description: `Launching VS Code for: ${path}`,
      });
      try {
        const result = await window.clarityDeck.openVSCode(path);
        if (!result?.success) {
          toast({
            title: "Failed to open VS Code",
            description: result?.error ?? "Unknown error",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Failed to open VS Code:", error);
        toast({
          title: "Failed to open VS Code",
          description: error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Opening VS Code (simulated)",
        description: `Launching VS Code for: ${path}`,
      });
      console.log("Opening VS Code at:", path);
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

              {/* Theme Toggle */}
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
                onOpenVSCode={handleOpenVSCode}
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
