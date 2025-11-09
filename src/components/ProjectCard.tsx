import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Project } from "@/types/project";
import { buildDeviconUrl, FALLBACK_VARIANTS, getDeviconSlug } from "@/utils/devicon";
import { Code, Edit, Pin, PinOff, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface ProjectCardProps {
  project: Project;
  onEdit: (project: Project) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onOpenVSCode: (path: string) => void;
}

export function ProjectCard({
  project,
  onEdit,
  onDelete,
  onTogglePin,
  onOpenVSCode,
}: ProjectCardProps) {
  return (
    <Card className='group relative overflow-hidden bg-gradient-to-br from-card to-card/80 backdrop-blur-sm border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-[var(--shadow-card-hover)] shadow-[var(--shadow-card)]'>
      <div className='p-6'>
        <div className='flex items-start justify-between mb-3'>
          <div className='flex-1'>
            <h3 className='text-lg font-semibold text-foreground mb-1'>
              {project.name}
            </h3>
            <p className='text-sm text-muted-foreground line-clamp-2'>
              {project.description}
            </p>
          </div>
          <Button
            variant='ghost'
            size='icon'
            onClick={() => onTogglePin(project.id)}
            className='ml-2 hover:bg-accent/10'>
            {project.pinned ? (
              <Pin className='h-4 w-4 text-primary fill-primary' />
            ) : (
              <PinOff className='h-4 w-4 text-muted-foreground' />
            )}
          </Button>
        </div>

        <div className='flex flex-wrap gap-2 mb-4'>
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

        <div className='flex gap-2'>
          <Button
            onClick={() => onOpenVSCode(project.path)}
            className='flex-1 bg-primary hover:bg-primary/90 text-primary-foreground'
            size='sm'>
            <Code className='h-4 w-4 mr-2' />
            VS Code
          </Button>
          <Button
            variant='outline'
            size='sm'
            onClick={() => onEdit(project)}
            className='hover:bg-accent/10'>
            <Edit className='h-4 w-4' />
          </Button>
          <Button
            variant='outline'
            size='sm'
            onClick={() => onDelete(project.id)}
            className='hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30'>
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
