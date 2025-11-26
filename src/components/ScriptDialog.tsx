import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Project, ProjectScript } from "@/types/project";
import { useLanguage } from "@/contexts/LanguageContext";
import { Play, Plus, Trash2, Edit, Save, X, Star } from "lucide-react";
import { useEffect, useState } from "react";

interface ScriptDialogProps {
  open: boolean;
  onClose: () => void;
  project: Project | null;
  onSaveScripts: (projectId: string, scripts: ProjectScript[]) => void;
  onRunScript: (project: Project, script: ProjectScript) => void;
}

export function ScriptDialog({
  open,
  onClose,
  project,
  onSaveScripts,
  onRunScript,
}: ScriptDialogProps) {
  const { t } = useLanguage();
  const [scripts, setScripts] = useState<ProjectScript[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCommand, setEditCommand] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCommand, setNewCommand] = useState("");

  useEffect(() => {
    if (project) {
      setScripts(project.scripts ?? []);
    } else {
      setScripts([]);
    }
    setEditingId(null);
    setIsAdding(false);
    setNewName("");
    setNewCommand("");
  }, [project, open]);

  const handleAddScript = () => {
    if (!newCommand.trim()) return;

    const newScript: ProjectScript = {
      id: crypto.randomUUID(),
      name: newName.trim() || newCommand.trim(), // Use command as name if no label
      command: newCommand.trim(),
    };

    const updatedScripts = [...scripts, newScript];
    setScripts(updatedScripts);
    setNewName("");
    setNewCommand("");
    setIsAdding(false);

    if (project) {
      onSaveScripts(project.id, updatedScripts);
    }
  };

  const handleDeleteScript = (scriptId: string) => {
    const updatedScripts = scripts.filter((s) => s.id !== scriptId);
    setScripts(updatedScripts);

    if (project) {
      onSaveScripts(project.id, updatedScripts);
    }
  };

  const handleToggleFavorite = (scriptId: string) => {
    const updatedScripts = scripts.map((s) =>
      s.id === scriptId ? { ...s, favorite: !s.favorite } : s
    );
    setScripts(updatedScripts);

    if (project) {
      onSaveScripts(project.id, updatedScripts);
    }
  };

  const handleStartEdit = (script: ProjectScript) => {
    setEditingId(script.id);
    setEditName(script.name);
    setEditCommand(script.command);
  };

  const handleSaveEdit = () => {
    if (!editingId || !editCommand.trim()) return;

    const updatedScripts = scripts.map((s) =>
      s.id === editingId
        ? { ...s, name: editName.trim() || editCommand.trim(), command: editCommand.trim() }
        : s
    );
    setScripts(updatedScripts);
    setEditingId(null);

    if (project) {
      onSaveScripts(project.id, updatedScripts);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditName("");
    setEditCommand("");
  };

  const handleRunScript = (script: ProjectScript) => {
    if (project) {
      onRunScript(project, script);
    }
  };

  if (!project) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className='sm:max-w-[500px] bg-card border-border'>
        <DialogHeader>
          <DialogTitle className='text-foreground'>
            {t.scriptDialog.title} - {project.name}
          </DialogTitle>
        </DialogHeader>

        <div className='space-y-4 py-4'>
          {scripts.length === 0 && !isAdding && (
            <p className='text-sm text-muted-foreground text-center py-4'>
              {t.scriptDialog.noScripts}
            </p>
          )}

          {scripts.map((script) => (
            <div
              key={script.id}
              className='border border-border rounded-lg p-3 space-y-2'
            >
              {editingId === script.id ? (
                <>
                  <div className='space-y-2'>
                    <Input
                      value={editCommand}
                      onChange={(e) => setEditCommand(e.target.value)}
                      placeholder={t.scriptDialog.commandPlaceholder}
                      className='bg-background border-border font-mono text-base h-11'
                      autoFocus
                    />
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder={t.scriptDialog.labelPlaceholder}
                      className='bg-background border-border text-sm text-muted-foreground'
                    />
                  </div>
                  <div className='flex gap-2 justify-end'>
                    <Button
                      size='sm'
                      variant='ghost'
                      onClick={handleCancelEdit}
                    >
                      <X className='h-4 w-4 mr-1' />
                      {t.scriptDialog.cancel}
                    </Button>
                    <Button
                      size='sm'
                      onClick={handleSaveEdit}
                      disabled={!editCommand.trim()}
                    >
                      <Save className='h-4 w-4 mr-1' />
                      {t.scriptDialog.save}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className='flex items-center justify-between'>
                    <code className='font-mono text-sm text-foreground bg-background px-2 py-1 rounded'>
                      {script.command}
                    </code>
                    <div className='flex gap-1'>
                      <Button
                        size='icon'
                        variant='ghost'
                        className='h-8 w-8 hover:bg-primary/10 hover:text-primary'
                        onClick={() => handleRunScript(script)}
                        title={t.scriptDialog.run}
                      >
                        <Play className='h-4 w-4' />
                      </Button>
                      <Button
                        size='icon'
                        variant='ghost'
                        className='h-8 w-8'
                        onClick={() => handleStartEdit(script)}
                        title={t.scriptDialog.edit}
                      >
                        <Edit className='h-4 w-4' />
                      </Button>
                      <Button
                        size='icon'
                        variant='ghost'
                        className={`h-8 w-8 ${
                          script.favorite
                            ? "text-yellow-500 hover:text-yellow-600"
                            : "hover:text-yellow-500"
                        }`}
                        onClick={() => handleToggleFavorite(script.id)}
                        title={script.favorite ? t.scriptDialog.unfavorite : t.scriptDialog.favorite}
                      >
                        <Star className={`h-4 w-4 ${script.favorite ? "fill-current" : ""}`} />
                      </Button>
                      <Button
                        size='icon'
                        variant='ghost'
                        className='h-8 w-8 hover:bg-destructive/10 hover:text-destructive'
                        onClick={() => handleDeleteScript(script.id)}
                        title={t.scriptDialog.delete}
                      >
                        <Trash2 className='h-4 w-4' />
                      </Button>
                    </div>
                  </div>
                  {script.name && (
                    <span className='text-xs text-muted-foreground'>
                      {script.name}
                    </span>
                  )}
                </>
              )}
            </div>
          ))}

          {isAdding ? (
            <div className='border border-dashed border-primary/50 rounded-lg p-3 space-y-2'>
              <div className='space-y-2'>
                <Input
                  value={newCommand}
                  onChange={(e) => setNewCommand(e.target.value)}
                  placeholder={t.scriptDialog.commandPlaceholder}
                  className='bg-background border-border font-mono text-base h-11'
                  autoFocus
                />
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={t.scriptDialog.labelPlaceholder}
                  className='bg-background border-border text-sm'
                />
              </div>
              <div className='flex gap-2 justify-end'>
                <Button
                  size='sm'
                  variant='ghost'
                  onClick={() => {
                    setIsAdding(false);
                    setNewName("");
                    setNewCommand("");
                  }}
                >
                  {t.scriptDialog.cancel}
                </Button>
                <Button
                  size='sm'
                  onClick={handleAddScript}
                  disabled={!newCommand.trim()}
                >
                  <Plus className='h-4 w-4 mr-1' />
                  {t.scriptDialog.add}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant='outline'
              className='w-full border-dashed'
              onClick={() => setIsAdding(true)}
            >
              <Plus className='h-4 w-4 mr-2' />
              {t.scriptDialog.addScript}
            </Button>
          )}
        </div>

        <DialogFooter>
          <Button variant='outline' onClick={onClose}>
            {t.scriptDialog.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
