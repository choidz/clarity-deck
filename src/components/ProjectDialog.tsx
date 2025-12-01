import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IDE_LIST, IdeKey } from "@/constants/ides";
import { Project } from "@/types/project";
import { useLanguage } from "@/contexts/LanguageContext";
import { Loader2, X, RefreshCw, Plus } from "lucide-react";
import { useEffect, useState } from "react";

interface ProjectDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (project: Partial<Project>) => void;
  project?: Project | null;
}

export function ProjectDialog({
  open,
  onClose,
  onSave,
  project,
}: ProjectDialogProps) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [path, setPath] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [preferredIde, setPreferredIde] = useState<IdeKey>("vscode");
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description);
      setPath(project.path);
      setTags(project.tags);
      setTagInput("");
      setPreferredIde(project.preferredIde ?? "vscode");
    } else {
      setName("");
      setDescription("");
      setPath("");
      setTags([]);
      setTagInput("");
      setPreferredIde("vscode");
    }
  }, [project, open]);

  // Add a new tag
  const handleAddTag = () => {
    const newTag = tagInput.trim().toLowerCase();
    if (newTag && !tags.includes(newTag)) {
      setTags([...tags, newTag]);
      setTagInput("");
    }
  };

  // Remove a tag
  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  // Re-detect tags from project path
  const handleRedetectTags = async () => {
    if (!path || !window.clarityDeck?.detectProject) return;

    setDetecting(true);
    try {
      const result = await window.clarityDeck.detectProject(path);
      if (result.success && result.project?.tags) {
        setTags(result.project.tags);
      }
    } catch (error) {
      console.error("Failed to detect project:", error);
    } finally {
      setDetecting(false);
    }
  };

  // Auto-detect project info when path changes (only for new projects)
  const detectProjectInfo = async (projectPath: string) => {
    if (!projectPath || !window.clarityDeck?.detectProject) return;

    setDetecting(true);
    try {
      const result = await window.clarityDeck.detectProject(projectPath);
      if (result.success && result.project) {
        // Only auto-fill if fields are empty (don't override user input)
        if (!name) setName(result.project.name);
        if (!description) setDescription(result.project.description || "");
        setTags(result.project.tags || []);
        // Set recommended IDE if available
        if (result.project.recommendedIde) {
          setPreferredIde(result.project.recommendedIde);
        }
      }
    } catch (error) {
      console.error("Failed to detect project:", error);
    } finally {
      setDetecting(false);
    }
  };

  const handleSave = () => {
    onSave({
      id: project?.id,
      name,
      description,
      path,
      tags,
      pinned: project?.pinned || false,
      preferredIde,
    });
    onClose();
  };

  const handleBrowsePath = async () => {
    if (typeof window === "undefined" || !window.clarityDeck?.selectFolder) {
      return;
    }
    const selectedPath = await window.clarityDeck.selectFolder();
    if (selectedPath) {
      setPath(selectedPath);
      // Auto-detect for new projects only
      if (!project) {
        detectProjectInfo(selectedPath);
      }
    }
  };

  const canBrowsePath = typeof window !== "undefined" && Boolean(window.clarityDeck?.selectFolder);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className='sm:max-w-[500px] bg-card border-border'>
        <DialogHeader>
          <DialogTitle className='text-foreground'>
            {project ? t.projectDialog.editProject : t.projectDialog.newProject}
          </DialogTitle>
        </DialogHeader>
        <div className='space-y-4 py-4'>
          <div className='space-y-2'>
            <Label htmlFor='path' className='text-foreground'>
              {t.projectDialog.projectPath}
            </Label>
            <div className='flex gap-2'>
              <Input
                id='path'
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder={t.projectDialog.pathPlaceholder}
                className='bg-background border-border'
              />
              <Button
                type='button'
                variant='secondary'
                onClick={handleBrowsePath}
                disabled={!canBrowsePath || detecting}>
                {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : t.projectDialog.browse}
              </Button>
            </div>
          </div>
          <div className='space-y-2'>
            <Label htmlFor='name' className='text-foreground'>
              {t.projectDialog.projectName}
            </Label>
            <Input
              id='name'
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.projectDialog.namePlaceholder}
              className='bg-background border-border'
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='description' className='text-foreground'>
              {t.projectDialog.description}
            </Label>
            <Textarea
              id='description'
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.projectDialog.descriptionPlaceholder}
              className='bg-background border-border resize-none'
              rows={2}
            />
          </div>
          <div className='space-y-2'>
            <div className='flex items-center justify-between'>
              <Label className='text-foreground'>
                {t.projectDialog.detectedTags || "Tags"}
              </Label>
              {path && (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={handleRedetectTags}
                  disabled={detecting}
                  className='h-7 text-xs text-muted-foreground hover:text-foreground'
                >
                  {detecting ? (
                    <Loader2 className='h-3 w-3 animate-spin mr-1' />
                  ) : (
                    <RefreshCw className='h-3 w-3 mr-1' />
                  )}
                  {t.projectDialog.redetect || "Re-detect"}
                </Button>
              )}
            </div>
            <div className='flex flex-wrap gap-1.5 mb-2'>
              {tags.map((tag) => (
                <Badge
                  key={tag}
                  variant='secondary'
                  className='text-xs flex items-center gap-1 pr-1'
                >
                  {tag}
                  <button
                    type='button'
                    onClick={() => handleRemoveTag(tag)}
                    className='ml-1 hover:bg-destructive/20 rounded-full p-0.5'
                  >
                    <X className='h-3 w-3' />
                  </button>
                </Badge>
              ))}
            </div>
            <div className='flex gap-2'>
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder={t.projectDialog.tagPlaceholder || "Add tag..."}
                className='bg-background border-border text-sm h-8'
              />
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={handleAddTag}
                disabled={!tagInput.trim()}
                className='h-8'
              >
                <Plus className='h-4 w-4' />
              </Button>
            </div>
          </div>
          <div className='space-y-2'>
            <Label className='text-foreground'>{t.projectDialog.preferredIde}</Label>
            <div className='flex flex-wrap gap-2'>
              {IDE_LIST.map((ide) => (
                <button
                  key={ide.id}
                  type='button'
                  onClick={() => setPreferredIde(ide.id)}
                  className={`px-3 py-2 rounded-md border text-sm ${
                    preferredIde === ide.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/50"
                  }`}>
                  {ide.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={onClose}>
            {t.projectDialog.cancel}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!name || !path}
            className='bg-primary hover:bg-primary/90'>
            {project ? t.projectDialog.save : t.projectDialog.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
