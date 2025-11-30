import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Project } from "@/types/project";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import type { GitStatus, GitFileStatus } from "@/types/electron";
import {
  GitBranch,
  GitCommit,
  Upload,
  Download,
  RefreshCcw,
  Check,
  X,
  FileText,
  FilePlus,
  FileX,
  FileMinus,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface GitDialogProps {
  open: boolean;
  onClose: () => void;
  project: Project | null;
}

type FileStatusType = "staged" | "modified" | "deleted" | "untracked" | "conflicted";

interface FileItem {
  path: string;
  status: FileStatusType;
  selected: boolean;
}

export function GitDialog({ open, onClose, project }: GitDialogProps) {
  const { t } = useLanguage();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [commitMessage, setCommitMessage] = useState("");
  const [currentBranch, setCurrentBranch] = useState<string>("");
  const [branches, setBranches] = useState<{ local: string[]; remote: string[] }>({ local: [], remote: [] });
  const [showBranches, setShowBranches] = useState(false);
  const [operating, setOperating] = useState<string | null>(null);

  // Load git status
  const loadStatus = useCallback(async () => {
    if (!project?.path || !window.clarityDeck?.git) return;

    setLoading(true);
    try {
      const result = await window.clarityDeck.git.getStatus(project.path);
      if (result.success && result.status) {
        setStatus(result.status);
        setCurrentBranch(result.status.current || "");

        // Combine all files into a single list
        const allFiles: FileItem[] = [
          ...result.status.files.staged.map((f) => ({ ...f, selected: true })),
          ...result.status.files.modified.map((f) => ({ ...f, selected: false })),
          ...result.status.files.deleted.map((f) => ({ ...f, selected: false })),
          ...result.status.files.untracked.map((f) => ({ ...f, selected: false })),
          ...result.status.files.conflicted.map((f) => ({ ...f, selected: false })),
        ];
        setFiles(allFiles);
      }

      // Load branches
      const branchResult = await window.clarityDeck.git.getBranches(project.path);
      if (branchResult.success) {
        setBranches({
          local: branchResult.local || [],
          remote: branchResult.remote || [],
        });
      }
    } catch (error) {
      console.error("Failed to load git status:", error);
    } finally {
      setLoading(false);
    }
  }, [project?.path]);

  useEffect(() => {
    if (open && project) {
      loadStatus();
      setCommitMessage("");
    }
  }, [open, project, loadStatus]);

  const toggleFileSelection = (path: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.path === path ? { ...f, selected: !f.selected } : f))
    );
  };

  const selectAll = () => {
    setFiles((prev) => prev.map((f) => ({ ...f, selected: true })));
  };

  const deselectAll = () => {
    setFiles((prev) => prev.map((f) => ({ ...f, selected: false })));
  };

  const handleStage = async () => {
    if (!project?.path || !window.clarityDeck?.git) return;

    const filesToStage = files.filter((f) => f.selected && f.status !== "staged").map((f) => f.path);
    if (filesToStage.length === 0) return;

    setOperating("stage");
    try {
      const result = await window.clarityDeck.git.stage({
        projectPath: project.path,
        files: filesToStage,
      });

      if (result.success) {
        toast({ title: t.git?.staged || "Files staged" });
        await loadStatus();
      } else {
        toast({ title: t.git?.error || "Error", description: result.error, variant: "destructive" });
      }
    } finally {
      setOperating(null);
    }
  };

  const handleUnstage = async () => {
    if (!project?.path || !window.clarityDeck?.git) return;

    const filesToUnstage = files.filter((f) => f.selected && f.status === "staged").map((f) => f.path);
    if (filesToUnstage.length === 0) return;

    setOperating("unstage");
    try {
      const result = await window.clarityDeck.git.unstage({
        projectPath: project.path,
        files: filesToUnstage,
      });

      if (result.success) {
        toast({ title: t.git?.unstaged || "Files unstaged" });
        await loadStatus();
      } else {
        toast({ title: t.git?.error || "Error", description: result.error, variant: "destructive" });
      }
    } finally {
      setOperating(null);
    }
  };

  const handleCommit = async () => {
    if (!project?.path || !window.clarityDeck?.git || !commitMessage.trim()) return;

    // First stage selected files
    const filesToStage = files.filter((f) => f.selected && f.status !== "staged").map((f) => f.path);
    if (filesToStage.length > 0) {
      await window.clarityDeck.git.stage({
        projectPath: project.path,
        files: filesToStage,
      });
    }

    setOperating("commit");
    try {
      const result = await window.clarityDeck.git.commit({
        projectPath: project.path,
        message: commitMessage.trim(),
      });

      if (result.success) {
        toast({
          title: t.git?.committed || "Committed",
          description: `${result.commit?.substring(0, 7)}`,
        });
        setCommitMessage("");
        await loadStatus();
      } else {
        toast({ title: t.git?.error || "Error", description: result.error, variant: "destructive" });
      }
    } finally {
      setOperating(null);
    }
  };

  const handlePush = async () => {
    if (!project?.path || !window.clarityDeck?.git) return;

    setOperating("push");
    try {
      const result = await window.clarityDeck.git.push({
        projectPath: project.path,
      });

      if (result.success) {
        toast({ title: t.git?.pushed || "Pushed successfully" });
        await loadStatus();
      } else {
        toast({ title: t.git?.error || "Error", description: result.error, variant: "destructive" });
      }
    } finally {
      setOperating(null);
    }
  };

  const handlePull = async () => {
    if (!project?.path || !window.clarityDeck?.git) return;

    setOperating("pull");
    try {
      const result = await window.clarityDeck.git.pull({
        projectPath: project.path,
      });

      if (result.success) {
        toast({
          title: t.git?.pulled || "Pulled successfully",
          description: result.summary ? `${result.summary.changes} changes` : undefined,
        });
        await loadStatus();
      } else {
        toast({ title: t.git?.error || "Error", description: result.error, variant: "destructive" });
      }
    } finally {
      setOperating(null);
    }
  };

  const handleFetch = async () => {
    if (!project?.path || !window.clarityDeck?.git) return;

    setOperating("fetch");
    try {
      const result = await window.clarityDeck.git.fetch({
        projectPath: project.path,
        prune: true,
      });

      if (result.success) {
        toast({ title: t.git?.fetched || "Fetched successfully" });
        await loadStatus();
      } else {
        toast({ title: t.git?.error || "Error", description: result.error, variant: "destructive" });
      }
    } finally {
      setOperating(null);
    }
  };

  const handleCheckout = async (branch: string) => {
    if (!project?.path || !window.clarityDeck?.git) return;

    setOperating("checkout");
    try {
      const result = await window.clarityDeck.git.checkout({
        projectPath: project.path,
        branch,
      });

      if (result.success) {
        toast({ title: t.git?.checkedOut || "Branch switched", description: branch });
        setShowBranches(false);
        await loadStatus();
      } else {
        toast({ title: t.git?.error || "Error", description: result.error, variant: "destructive" });
      }
    } finally {
      setOperating(null);
    }
  };

  const handleDiscard = async () => {
    if (!project?.path || !window.clarityDeck?.git) return;

    const filesToDiscard = files
      .filter((f) => f.selected && (f.status === "modified" || f.status === "deleted"))
      .map((f) => f.path);

    if (filesToDiscard.length === 0) return;

    setOperating("discard");
    try {
      const result = await window.clarityDeck.git.discard({
        projectPath: project.path,
        files: filesToDiscard,
      });

      if (result.success) {
        toast({ title: t.git?.discarded || "Changes discarded" });
        await loadStatus();
      } else {
        toast({ title: t.git?.error || "Error", description: result.error, variant: "destructive" });
      }
    } finally {
      setOperating(null);
    }
  };

  const getFileIcon = (status: FileStatusType) => {
    switch (status) {
      case "staged":
        return <Check className="h-4 w-4 text-green-500" />;
      case "modified":
        return <FileText className="h-4 w-4 text-yellow-500" />;
      case "deleted":
        return <FileX className="h-4 w-4 text-red-500" />;
      case "untracked":
        return <FilePlus className="h-4 w-4 text-blue-500" />;
      case "conflicted":
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getStatusLabel = (status: FileStatusType) => {
    switch (status) {
      case "staged":
        return t.git?.statusStaged || "Staged";
      case "modified":
        return t.git?.statusModified || "Modified";
      case "deleted":
        return t.git?.statusDeleted || "Deleted";
      case "untracked":
        return t.git?.statusUntracked || "Untracked";
      case "conflicted":
        return t.git?.statusConflicted || "Conflicted";
      default:
        return status;
    }
  };

  const selectedCount = files.filter((f) => f.selected).length;
  const stagedCount = files.filter((f) => f.status === "staged").length;
  const hasSelectedNonStaged = files.some((f) => f.selected && f.status !== "staged");
  const hasSelectedStaged = files.some((f) => f.selected && f.status === "staged");

  if (!project) return null;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Git: {project.name}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="flex-1 overflow-hidden flex flex-col gap-4">
            {/* Branch & Status */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-muted-foreground" />
                <button
                  className="flex items-center gap-1 px-2 py-1 rounded hover:bg-accent"
                  onClick={() => setShowBranches(!showBranches)}
                >
                  <span className="font-medium">{currentBranch}</span>
                  {showBranches ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                {status?.tracking && (
                  <span className="text-sm text-muted-foreground">
                    {status.ahead > 0 && <span className="text-green-500">+{status.ahead}</span>}
                    {status.ahead > 0 && status.behind > 0 && " / "}
                    {status.behind > 0 && <span className="text-red-500">-{status.behind}</span>}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleFetch}
                  disabled={!!operating}
                  title="Fetch"
                >
                  {operating === "fetch" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCcw className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePull}
                  disabled={!!operating || !status?.hasRemote}
                  title={t.git?.pull || "Pull"}
                >
                  {operating === "pull" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span className="ml-1">{t.git?.pull || "Pull"}</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePush}
                  disabled={!!operating || !status?.hasRemote}
                  title={t.git?.push || "Push"}
                >
                  {operating === "push" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span className="ml-1">{t.git?.push || "Push"}</span>
                </Button>
              </div>
            </div>

            {/* Branch Selector */}
            {showBranches && (
              <div className="border rounded-md p-2 bg-muted/30">
                <div className="text-sm font-medium mb-2">{t.git?.localBranches || "Local Branches"}</div>
                <div className="flex flex-wrap gap-1 mb-3">
                  {branches.local.map((branch) => (
                    <Button
                      key={branch}
                      variant={branch === currentBranch ? "default" : "outline"}
                      size="sm"
                      onClick={() => branch !== currentBranch && handleCheckout(branch)}
                      disabled={!!operating || branch === currentBranch}
                    >
                      {branch}
                    </Button>
                  ))}
                </div>
                {branches.remote.length > 0 && (
                  <>
                    <div className="text-sm font-medium mb-2">{t.git?.remoteBranches || "Remote Branches"}</div>
                    <div className="flex flex-wrap gap-1">
                      {branches.remote.map((branch) => (
                        <Button
                          key={branch}
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCheckout(branch)}
                          disabled={!!operating}
                          className="text-muted-foreground"
                        >
                          {branch}
                        </Button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Files */}
            <div className="flex-1 min-h-0 border rounded-md">
              <div className="flex items-center justify-between p-2 border-b bg-muted/30">
                <span className="text-sm font-medium">
                  {t.git?.changes || "Changes"} ({files.length})
                  {selectedCount > 0 && ` - ${selectedCount} ${t.git?.selected || "selected"}`}
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={selectAll}>
                    {t.git?.selectAll || "Select All"}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={deselectAll}>
                    {t.git?.deselect || "Deselect"}
                  </Button>
                </div>
              </div>
              <div className="h-48 overflow-auto">
                {files.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-muted-foreground py-8">
                    <Check className="h-5 w-5 mr-2" />
                    {t.git?.workingTreeClean || "Working tree clean"}
                  </div>
                ) : (
                  <div className="p-2 space-y-1">
                    {files.map((file) => (
                      <div
                        key={file.path}
                        className="flex items-center gap-2 px-2 py-1 rounded hover:bg-accent/50 cursor-pointer"
                        onClick={() => toggleFileSelection(file.path)}
                      >
                        <Checkbox
                          checked={file.selected}
                          onCheckedChange={() => toggleFileSelection(file.path)}
                        />
                        {getFileIcon(file.status)}
                        <span className="flex-1 text-sm truncate" title={file.path}>
                          {file.path}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {getStatusLabel(file.status)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* File Actions */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleStage}
                disabled={!!operating || !hasSelectedNonStaged}
              >
                {operating === "stage" ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                {t.git?.stageSelected || "Stage Selected"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleUnstage}
                disabled={!!operating || !hasSelectedStaged}
              >
                {operating === "unstage" ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                {t.git?.unstage || "Unstage"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDiscard}
                disabled={!!operating || selectedCount === 0}
                className="text-destructive hover:text-destructive"
              >
                {operating === "discard" ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                {t.git?.discard || "Discard"}
              </Button>
            </div>

            {/* Commit */}
            <div className="space-y-2">
              <Textarea
                placeholder={t.git?.commitMessage || "Commit message..."}
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                className="resize-none"
                rows={3}
              />
              <Button
                className="w-full"
                onClick={handleCommit}
                disabled={!!operating || !commitMessage.trim() || (selectedCount === 0 && stagedCount === 0)}
              >
                {operating === "commit" ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <GitCommit className="h-4 w-4 mr-2" />
                )}
                {t.git?.commit || "Commit"} {selectedCount > 0 ? `(${selectedCount} ${t.git?.files || "files"})` : stagedCount > 0 ? `(${stagedCount} ${t.git?.statusStaged?.toLowerCase() || "staged"})` : ""}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
