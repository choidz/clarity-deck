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
import { Project } from "@/types/project";
import { X } from "lucide-react";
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
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [path, setPath] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description);
      setPath(project.path);
      setTags(project.tags);
    } else {
      setName("");
      setDescription("");
      setPath("");
      setTags([]);
    }
    setTagInput("");
  }, [project, open]);

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      setTags([...tags, trimmedTag]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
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
    }
  };

  const canBrowsePath = typeof window !== "undefined" && Boolean(window.clarityDeck?.selectFolder);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className='sm:max-w-[500px] bg-card border-border'>
        <DialogHeader>
          <DialogTitle className='text-foreground'>
            {project ? "Edit Project" : "New Project"}
          </DialogTitle>
        </DialogHeader>
        <div className='space-y-4 py-4'>
          <div className='space-y-2'>
            <Label htmlFor='name' className='text-foreground'>
              Project Name
            </Label>
            <Input
              id='name'
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='My Awesome Project'
              className='bg-background border-border'
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='description' className='text-foreground'>
              Description
            </Label>
            <Textarea
              id='description'
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='A brief description of your project'
              className='bg-background border-border resize-none'
              rows={3}
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='path' className='text-foreground'>
              Project Path
            </Label>
            <div className='flex gap-2'>
              <Input
                id='path'
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder='/path/to/your/project'
                className='bg-background border-border'
              />
              <Button
                type='button'
                variant='secondary'
                onClick={handleBrowsePath}
                disabled={!canBrowsePath}>
                Browse
              </Button>
            </div>
          </div>
          <div className='space-y-2'>
            <Label htmlFor='tags' className='text-foreground'>
              Tags
            </Label>
            <div className='flex gap-2'>
              <Input
                id='tags'
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder='JavaScript, React, etc.'
                className='bg-background border-border'
              />
              <Button type='button' onClick={handleAddTag} variant='secondary'>
                Add
              </Button>
            </div>
            {tags.length > 0 && (
              <div className='flex flex-wrap gap-2 mt-3'>
                {tags.map((tag) => (
                  <Badge key={tag} variant='secondary' className='pl-2 pr-1'>
                    {tag}
                    <button
                      onClick={() => handleRemoveTag(tag)}
                      className='ml-1 hover:bg-accent/20 rounded-full p-0.5'>
                      <X className='h-3 w-3' />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!name || !path}
            className='bg-primary hover:bg-primary/90'>
            {project ? "Save Changes" : "Create Project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
