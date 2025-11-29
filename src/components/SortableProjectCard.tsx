import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ProjectCard } from "./ProjectCard";
import type { Project } from "@/types/project";
import { GripVertical } from "lucide-react";

interface SortableProjectCardProps {
  project: Project;
  onEdit: (project: Project) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onOpenProject: (project: Project) => void;
  onScanProject: (projectId: string) => void;
  onOpenTerminal: (project: Project) => void;
  onOpenScriptDialog: (project: Project) => void;
  onOpenGitDialog: (project: Project) => void;
  selected?: boolean;
  scanning?: boolean;
}

export function SortableProjectCard({
  project,
  ...props
}: SortableProjectCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: project.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group/sortable h-full">
      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute left-0 top-0 bottom-0 w-6 flex items-center justify-center cursor-grab active:cursor-grabbing opacity-0 group-hover/sortable:opacity-100 transition-opacity z-10 hover:bg-accent/20 rounded-l-lg"
        title="Drag to reorder"
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="pl-2 h-full">
        <ProjectCard project={project} {...props} />
      </div>
    </div>
  );
}
