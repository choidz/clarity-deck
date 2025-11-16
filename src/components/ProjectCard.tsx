import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IDE_LABELS } from "@/constants/ides";
import { Project } from "@/types/project";
import {
  buildDeviconUrl,
  FALLBACK_VARIANTS,
  getDeviconSlug,
} from "@/utils/devicon";
import {
  Code,
  Edit,
  Pin,
  PinOff,
  Play,
  RefreshCcw,
  Terminal,
  Trash2,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useMemo, useState } from "react";

interface ProjectCardProps {
  project: Project;
  onEdit: (project: Project) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onOpenProject: (project: Project) => void;
  onScanProject: (projectId: string) => void;
  scanning?: boolean;
  selected?: boolean;
  onOpenTerminal: (project: Project) => void;
  onRunDevScript: (project: Project) => void;
}

export function ProjectCard({
  project,
  onEdit,
  onDelete,
  onTogglePin,
  onOpenProject,
  onScanProject,
  scanning = false,
  selected = false,
  onOpenTerminal,
  onRunDevScript,
}: ProjectCardProps) {
  const devScriptLabel =
    project.devScript && project.devScript.trim().length > 0
      ? project.devScript
      : "dev";

  return (
    <Card
      className={`group relative overflow-hidden bg-gradient-to-br from-card to-card/80 backdrop-blur-sm border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-[var(--shadow-card-hover)] shadow-[var(--shadow-card)] ${
        selected ? "ring-2 ring-primary border-primary/60" : ""
      }`}>
      <div className='p-6'>
        <div className='flex items-start justify-between mb-3'>
          <div className='flex-1'>
            <div className='flex items-start justify-between gap-3'>
              <h3 className='text-lg font-semibold text-foreground'>
                {project.name}
              </h3>
              <Button
                variant='ghost'
                size='icon'
                onClick={() => onTogglePin(project.id)}
                className='hover:bg-accent/10'
                title={project.pinned ? "Unpin project" : "Pin project to top"}>
                {project.pinned ? (
                  <Pin className='h-4 w-4 text-primary fill-primary' />
                ) : (
                  <PinOff className='h-4 w-4 text-muted-foreground' />
                )}
              </Button>
            </div>
            <p className='text-sm text-muted-foreground mt-1 line-clamp-2'>
              {project.description}
            </p>
            {project.note && (
              <p className='text-xs text-muted-foreground mt-1 line-clamp-1'>
                {project.note}
              </p>
            )}
          </div>
          <Button
            variant='ghost'
            size='icon'
            onClick={() => onScanProject(project.id)}
            disabled={scanning}
            className='ml-2 hover:bg-accent/10'
            title='Scan project status'>
            <RefreshCcw
              className={`h-4 w-4 ${scanning ? "animate-spin" : ""}`}
            />
          </Button>
        </div>

        <div className='flex flex-wrap gap-2 mb-2'>
          {project.tags.map((tag, index) => (
            <Badge
              key={index}
              variant='secondary'
              className='text-xs flex items-center gap-1'>
              <TagIcon tag={tag} />
              <span>{tag}</span>
            </Badge>
          ))}
        </div>

        {project.status && (
          <div className='text-xs text-muted-foreground mb-4 space-y-1'>
            <div className='flex flex-wrap items-center gap-1'>
              <span
                className={
                  project.status.gitDirty
                    ? "text-amber-400 font-medium"
                    : "text-emerald-400 font-medium"
                }>
                Git: {project.status.gitDirty ? "Dirty" : "Clean"}
              </span>
              {project.status.gitBranch && (
                <span className='text-muted-foreground'>
                  · {project.status.gitBranch}
                </span>
              )}
              {project.status.lastCommitDate && (
                <span className='text-muted-foreground'>
                  ·{" "}
                  {formatDistanceToNow(
                    new Date(project.status.lastCommitDate),
                    {
                      addSuffix: true,
                    }
                  )}
                </span>
              )}
            </div>
            {typeof project.status.dependencyOutdated !== "undefined" && (
              <div className='flex flex-wrap items-center gap-1'>
                <span
                  className={
                    project.status.dependencyOutdated
                      ? "text-rose-400 font-medium"
                      : "text-emerald-400 font-medium"
                  }>
                  Deps:{" "}
                  {project.status.dependencyOutdated
                    ? "Outdated"
                    : "Up to date"}
                </span>
                {project.status.dependencyTool && (
                  <span className='text-muted-foreground'>
                    ({project.status.dependencyTool.toUpperCase()})
                  </span>
                )}
                {project.status.dependencyDetails && (
                  <span className='text-rose-300'>
                    · {project.status.dependencyDetails}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        <div className='flex gap-2 items-center'>
          <Button
            onClick={() => onOpenProject(project)}
            className='flex-1 bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center gap-2'
            size='sm'
            title='Open project in preferred IDE'>
            <Code className='h-4 w-4' />
            <span>
              {IDE_LABELS[project.preferredIde ?? "vscode"] ?? "Open"}
            </span>
          </Button>
          <Button
            type='button'
            variant='outline'
            size='icon'
            onClick={() => onOpenTerminal(project)}
            className='hover:bg-accent/10'
            title='Open terminal at project path'>
            <Terminal className='h-4 w-4' />
          </Button>
          <Button
            type='button'
            variant='outline'
            size='icon'
            onClick={() => onRunDevScript(project)}
            className='hover:bg-accent/10'
            title={`Run "${devScriptLabel}" script (if available)`}>
            <Play className='h-4 w-4' />
          </Button>
          <Button
            variant='outline'
            size='sm'
            onClick={() => onEdit(project)}
            className='hover:bg-accent/10'
            title='Edit project'>
            <Edit className='h-4 w-4' />
          </Button>
          <Button
            variant='outline'
            size='sm'
            onClick={() => onDelete(project.id)}
            className='hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30'
            title='Delete project'>
            <Trash2 className='h-4 w-4' />
          </Button>
        </div>
      </div>
    </Card>
  );
}

const TagIcon = ({ tag }: { tag: string }) => {
  const slug = useMemo(() => getDeviconSlug(tag), [tag]);
  const [variantIndex, setVariantIndex] = useState(0);

  useEffect(() => {
    setVariantIndex(0);
  }, [slug]);

  if (!slug || variantIndex === -1) return null;

  const variant = FALLBACK_VARIANTS[variantIndex];
  if (!variant) return null;

  const src = buildDeviconUrl(slug, variant);

  const handleError = () => {
    setVariantIndex((prev) => {
      if (prev < FALLBACK_VARIANTS.length - 1) {
        return prev + 1;
      }
      return -1;
    });
  };

  return (
    <img
      src={src}
      alt=''
      aria-hidden='true'
      loading='lazy'
      className='w-4 h-4'
      onError={handleError}
    />
  );
};

