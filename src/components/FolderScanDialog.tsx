import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  FolderSearch,
  Loader2,
  FolderOpen,
  Check,
  AlertCircle,
} from "lucide-react";
import { useState } from "react";
import { useLanguage, interpolate } from "@/contexts/LanguageContext";

interface ScannedProject {
  path: string;
  name: string;
  description: string;
  type: string;
  tags: string[];
  framework?: string;
  frameworks?: string[];
  techStack?: string[];
}

interface FolderScanDialogProps {
  open: boolean;
  onClose: () => void;
  onImportProjects: (projects: ScannedProject[]) => void;
  existingPaths: string[];
}

export function FolderScanDialog({
  open,
  onClose,
  onImportProjects,
  existingPaths,
}: FolderScanDialogProps) {
  const { t } = useLanguage();
  const [scanning, setScanning] = useState(false);
  const [scannedProjects, setScannedProjects] = useState<ScannedProject[]>([]);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [scanComplete, setScanComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanPath, setScanPath] = useState<string | null>(null);

  const handleSelectFolder = async () => {
    if (!window.clarityDeck?.selectFolder) return;

    const folderPath = await window.clarityDeck.selectFolder();
    if (!folderPath) return;

    setScanPath(folderPath);
    setScanning(true);
    setError(null);
    setScanComplete(false);
    setScannedProjects([]);
    setSelectedPaths(new Set());

    try {
      const result = await window.clarityDeck.scanFolder({
        folderPath,
        maxDepth: 3,
      });

      if (result.success && result.projects) {
        // Filter out already existing projects
        const newProjects = result.projects.filter(
          (p: ScannedProject) => !existingPaths.includes(p.path)
        );
        setScannedProjects(newProjects);
        // Select all by default
        setSelectedPaths(new Set(newProjects.map((p: ScannedProject) => p.path)));
        setScanComplete(true);
      } else {
        setError(result.error || "Failed to scan folder");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to scan folder");
    } finally {
      setScanning(false);
    }
  };

  const handleToggleProject = (path: string) => {
    const newSelected = new Set(selectedPaths);
    if (newSelected.has(path)) {
      newSelected.delete(path);
    } else {
      newSelected.add(path);
    }
    setSelectedPaths(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedPaths.size === scannedProjects.length) {
      setSelectedPaths(new Set());
    } else {
      setSelectedPaths(new Set(scannedProjects.map((p) => p.path)));
    }
  };

  const handleImport = () => {
    const projectsToImport = scannedProjects.filter((p) =>
      selectedPaths.has(p.path)
    );
    onImportProjects(projectsToImport);
    handleClose();
  };

  const handleClose = () => {
    setScanning(false);
    setScannedProjects([]);
    setSelectedPaths(new Set());
    setScanComplete(false);
    setError(null);
    setScanPath(null);
    onClose();
  };

  const getTechColor = (tech: string | undefined) => {
    if (!tech) return "bg-gray-500/10 text-gray-300";
    const normalized = tech.toLowerCase().replace(/[.\s-]/g, "");
    const colors: Record<string, string> = {
      // Languages
      node: "bg-green-500/10 text-green-400",
      nodejs: "bg-green-500/10 text-green-400",
      javascript: "bg-yellow-500/10 text-yellow-300",
      typescript: "bg-blue-500/10 text-blue-400",
      rust: "bg-orange-500/10 text-orange-400",
      go: "bg-cyan-500/10 text-cyan-400",
      golang: "bg-cyan-500/10 text-cyan-400",
      python: "bg-yellow-500/10 text-yellow-300",
      java: "bg-red-500/10 text-red-400",
      kotlin: "bg-purple-500/10 text-purple-400",
      csharp: "bg-violet-500/10 text-violet-400",
      fsharp: "bg-blue-500/10 text-blue-400",
      php: "bg-indigo-500/10 text-indigo-400",
      ruby: "bg-rose-500/10 text-rose-400",
      swift: "bg-orange-500/10 text-orange-400",
      dart: "bg-sky-500/10 text-sky-400",
      // Frameworks
      react: "bg-cyan-500/10 text-cyan-400",
      reactnative: "bg-cyan-500/10 text-cyan-400",
      vue: "bg-emerald-500/10 text-emerald-400",
      vuejs: "bg-emerald-500/10 text-emerald-400",
      angular: "bg-red-500/10 text-red-400",
      svelte: "bg-orange-500/10 text-orange-400",
      nextjs: "bg-zinc-500/10 text-zinc-500",
      next: "bg-zinc-500/10 text-zinc-500",
      nuxt: "bg-emerald-500/10 text-emerald-400",
      nuxtjs: "bg-emerald-500/10 text-emerald-400",
      express: "bg-zinc-500/10 text-zinc-500",
      expressjs: "bg-zinc-500/10 text-zinc-500",
      nestjs: "bg-red-500/10 text-red-400",
      django: "bg-green-500/10 text-green-400",
      flask: "bg-zinc-500/10 text-zinc-500",
      fastapi: "bg-teal-500/10 text-teal-400",
      spring: "bg-green-500/10 text-green-400",
      springboot: "bg-green-500/10 text-green-400",
      laravel: "bg-red-500/10 text-red-400",
      rails: "bg-rose-500/10 text-rose-400",
      flutter: "bg-sky-500/10 text-sky-400",
      electron: "bg-cyan-500/10 text-cyan-400",
      tauri: "bg-yellow-500/10 text-yellow-300",
      // Libraries & Tools
      tailwind: "bg-cyan-500/10 text-cyan-400",
      tailwindcss: "bg-cyan-500/10 text-cyan-400",
      bootstrap: "bg-purple-500/10 text-purple-400",
      vite: "bg-purple-500/10 text-purple-400",
      webpack: "bg-blue-500/10 text-blue-400",
      prisma: "bg-zinc-500/10 text-zinc-500",
      graphql: "bg-pink-500/10 text-pink-400",
      mongodb: "bg-green-500/10 text-green-400",
      postgres: "bg-blue-500/10 text-blue-400",
      postgresql: "bg-blue-500/10 text-blue-400",
      mysql: "bg-blue-500/10 text-blue-400",
      redis: "bg-red-500/10 text-red-400",
      docker: "bg-blue-500/10 text-blue-400",
      kubernetes: "bg-blue-500/10 text-blue-400",
      aws: "bg-orange-500/10 text-orange-400",
      firebase: "bg-amber-500/10 text-amber-400",
      supabase: "bg-emerald-500/10 text-emerald-400",
    };
    return colors[normalized] || "bg-gray-500/10 text-gray-500";
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='w-[95vw] max-w-[600px] max-h-[85vh] bg-card border-border flex flex-col'>
        <DialogHeader>
          <DialogTitle className='text-foreground flex items-center gap-2'>
            <FolderSearch className='h-5 w-5' />
            {t.folderScan.title}
          </DialogTitle>
        </DialogHeader>

        <div className='flex-1 min-h-0 flex flex-col py-4'>
          {!scanComplete && !scanning && (
            <div className='flex flex-col items-center justify-center py-12 text-center'>
              <div className='w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4'>
                <FolderOpen className='h-8 w-8 text-primary' />
              </div>
              <h3 className='text-lg font-medium text-foreground mb-2'>
                {t.folderScan.selectFolderTitle}
              </h3>
              <p className='text-sm text-muted-foreground mb-6 max-w-sm'>
                {t.folderScan.selectFolderDesc}
              </p>
              <Button onClick={handleSelectFolder}>
                <FolderSearch className='h-4 w-4 mr-2' />
                {t.folderScan.selectFolder}
              </Button>
            </div>
          )}

          {scanning && (
            <div className='flex flex-col items-center justify-center py-12'>
              <Loader2 className='h-10 w-10 text-primary animate-spin mb-4' />
              <p className='text-sm text-muted-foreground'>
                {interpolate(t.folderScan.scanningPath, { path: scanPath || "" })}
              </p>
            </div>
          )}

          {error && (
            <div className='flex flex-col items-center justify-center py-12 text-center'>
              <AlertCircle className='h-10 w-10 text-destructive mb-4' />
              <p className='text-sm text-destructive mb-4'>{error}</p>
              <Button variant='outline' onClick={handleSelectFolder}>
                {t.folderScan.tryAgain}
              </Button>
            </div>
          )}

          {scanComplete && scannedProjects.length === 0 && (
            <div className='flex flex-col items-center justify-center py-12 text-center'>
              <div className='w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4'>
                <FolderOpen className='h-8 w-8 text-muted-foreground' />
              </div>
              <h3 className='text-lg font-medium text-foreground mb-2'>
                {t.folderScan.noNewProjects}
              </h3>
              <p className='text-sm text-muted-foreground mb-6'>
                {t.folderScan.noNewProjectsDesc}
              </p>
              <Button variant='outline' onClick={handleSelectFolder}>
                {t.folderScan.scanDifferentFolder}
              </Button>
            </div>
          )}

          {scanComplete && scannedProjects.length > 0 && (
            <>
              <div className='flex items-center justify-between mb-3'>
                <span className='text-sm text-muted-foreground'>
                  {interpolate(t.folderScan.foundProjects, {
                    count: scannedProjects.length,
                    path: scanPath || ""
                  })}
                </span>
                <Button
                  variant='ghost'
                  size='sm'
                  onClick={handleSelectAll}
                  className='text-xs'
                >
                  {selectedPaths.size === scannedProjects.length
                    ? t.folderScan.deselectAll
                    : t.folderScan.selectAll}
                </Button>
              </div>

              <div className='flex-1 min-h-0 overflow-y-auto space-y-2 pr-2 pb-2'>
                {scannedProjects.map((project) => (
                  <div
                    key={project.path}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      selectedPaths.has(project.path)
                        ? "border-primary/50 bg-primary/5"
                        : "border-border hover:border-border/80"
                    }`}
                    onClick={() => handleToggleProject(project.path)}
                  >
                    <div className='flex items-start gap-3'>
                      <Checkbox
                        checked={selectedPaths.has(project.path)}
                        onCheckedChange={() => handleToggleProject(project.path)}
                        className='mt-1'
                      />
                      <div className='flex-1 min-w-0'>
                        <div className='flex items-center gap-2 mb-1 flex-wrap'>
                          <span className='font-medium text-foreground truncate'>
                            {project.name || t.folderScan.unnamedProject}
                          </span>
                          {[project.framework, ...(project.techStack || []), project.type]
                            .filter(Boolean)
                            .sort((a, b) => {
                              const getPriority = (tech: string) => {
                                const t = tech.toLowerCase().replace(/[.\s-]/g, "");
                                // 0: 백엔드 주요 언어 (언어가 먼저)
                                const backendLang = ["python", "java", "go", "golang", "rust", "ruby", "php", "csharp", "fsharp"];
                                // 1: 프론트엔드/모바일 프레임워크 (프레임워크가 먼저)
                                const frontendFramework = ["react", "vue", "vuejs", "angular", "svelte", "flutter", "nextjs", "nuxtjs", "electron", "tauri", "reactnative"];
                                // 2: 프론트 언어
                                const frontendLang = ["typescript", "javascript", "kotlin", "dart", "swift"];
                                // 3: 백엔드 프레임워크
                                const backendFramework = ["django", "spring", "springboot", "laravel", "rails", "fastapi", "nestjs", "express", "expressjs", "flask"];
                                // 4: 보조 라이브러리/런타임
                                const low = ["node", "nodejs", "drf", "djangorestframework", "mybatis", "jpa", "prisma", "vite", "webpack", "tailwind", "tailwindcss", "bootstrap"];
                                if (backendLang.includes(t)) return 0;
                                if (frontendFramework.includes(t)) return 1;
                                if (frontendLang.includes(t)) return 2;
                                if (backendFramework.includes(t)) return 3;
                                if (low.includes(t)) return 5;
                                return 4;
                              };
                              return getPriority(a) - getPriority(b);
                            })
                            .slice(0, 2)
                            .map((tech, i) => (
                              <Badge
                                key={i}
                                variant='secondary'
                                className={`text-xs ${getTechColor(tech)}`}
                              >
                                {tech}
                              </Badge>
                            ))}
                        </div>
                        {project.description && (
                          <p className='text-xs text-muted-foreground line-clamp-1 mb-1'>
                            {project.description}
                          </p>
                        )}
                        <p className='text-xs text-muted-foreground/70 truncate'>
                          {project.path}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant='outline' onClick={handleClose}>
            {t.folderScan.cancel}
          </Button>
          {scanComplete && scannedProjects.length > 0 && (
            <Button
              onClick={handleImport}
              disabled={selectedPaths.size === 0}
              className='gap-2'
            >
              <Check className='h-4 w-4' />
              {interpolate(t.folderScan.import, { count: selectedPaths.size })}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
