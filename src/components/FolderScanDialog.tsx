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

  const getTypeColor = (type: string | undefined) => {
    if (!type) return "bg-gray-500/20 text-gray-400";
    const colors: Record<string, string> = {
      // Languages
      node: "bg-green-500/20 text-green-400",
      rust: "bg-orange-500/20 text-orange-400",
      go: "bg-cyan-500/20 text-cyan-400",
      python: "bg-yellow-500/20 text-yellow-400",
      java: "bg-red-500/20 text-red-400",
      kotlin: "bg-purple-500/20 text-purple-400",
      csharp: "bg-violet-500/20 text-violet-400",
      fsharp: "bg-blue-500/20 text-blue-400",
      php: "bg-indigo-500/20 text-indigo-400",
      ruby: "bg-rose-500/20 text-rose-400",
    };
    return colors[type] || "bg-gray-500/20 text-gray-400";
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

              <div className='flex-1 min-h-0 overflow-y-auto space-y-2 pr-2'>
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
                          {project.type && (
                            <Badge
                              variant='secondary'
                              className={`text-xs ${getTypeColor(project.type)}`}
                            >
                              {project.type}
                            </Badge>
                          )}
                          {project.framework && (
                            <Badge variant='outline' className='text-xs border-primary/50 text-primary'>
                              {project.framework}
                            </Badge>
                          )}
                          {project.techStack?.slice(0, 3).map((tech) => (
                            <Badge key={tech} variant='outline' className='text-xs text-muted-foreground'>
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
