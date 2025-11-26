import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ChevronLeft,
  ChevronRight,
  Code,
  Edit,
  Pin,
  Play,
  RefreshCcw,
  Terminal,
  Trash2,
  Search,
  LayoutGrid,
  List,
  Plus,
  HelpCircle,
  Star,
  Monitor,
  Keyboard,
} from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";

interface HelpDialogProps {
  open: boolean;
  onClose: () => void;
}

export function HelpDialog({ open, onClose }: HelpDialogProps) {
  const { t } = useLanguage();
  const [currentPage, setCurrentPage] = useState(0);

  const helpPages = [
    // Page 1: Welcome
    {
      title: t.help.welcomeTitle,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">{t.help.welcomeDesc}</p>
          <div className="bg-accent/20 rounded-lg p-4">
            <h4 className="font-medium mb-2">{t.help.keyFeatures}</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• {t.help.feature1}</li>
              <li>• {t.help.feature2}</li>
              <li>• {t.help.feature3}</li>
              <li>• {t.help.feature4}</li>
            </ul>
          </div>
        </div>
      ),
    },
    // Page 2: Header Buttons
    {
      title: t.help.headerTitle,
      content: (
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <Search className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.searchTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.help.searchDesc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <LayoutGrid className="h-5 w-5 text-muted-foreground" />
            <List className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.viewModeTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.help.viewModeDesc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <RefreshCcw className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.scanAllTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.help.scanAllDesc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <Plus className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.newProjectTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.help.newProjectDesc}
              </p>
            </div>
          </div>
        </div>
      ),
    },
    // Page 3: Project Card Buttons
    {
      title: t.help.projectCardTitle,
      content: (
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <Pin className="h-5 w-5 text-primary" />
            <div>
              <p className="font-medium">{t.help.pinTitle}</p>
              <p className="text-sm text-muted-foreground">{t.help.pinDesc}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <RefreshCcw className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.scanTitle}</p>
              <p className="text-sm text-muted-foreground">{t.help.scanDesc}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <Code className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.openIdeTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.help.openIdeDesc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <Terminal className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.terminalTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.help.terminalDesc}
              </p>
            </div>
          </div>
        </div>
      ),
    },
    // Page 4: Scripts & Actions
    {
      title: t.help.scriptsTitle,
      content: (
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <Play className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.scriptsButtonTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.help.scriptsButtonDesc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <Star className="h-5 w-5 text-yellow-500" />
            <div>
              <p className="font-medium">Favorite</p>
              <p className="text-sm text-muted-foreground">
                {t.help.scriptsTip}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <Edit className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.editTitle}</p>
              <p className="text-sm text-muted-foreground">{t.help.editDesc}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
            <Trash2 className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">{t.help.deleteTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.help.deleteDesc}
              </p>
            </div>
          </div>
        </div>
      ),
    },
    // Page 5: Git Status
    {
      title: t.help.gitStatusTitle,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">{t.help.gitStatusDesc}</p>
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
              <span className="text-emerald-400 font-medium">
                {t.help.gitClean}
              </span>
              <p className="text-sm text-muted-foreground">
                {t.help.gitCleanDesc}
              </p>
            </div>
            <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
              <span className="text-amber-400 font-medium">
                {t.help.gitDirty}
              </span>
              <p className="text-sm text-muted-foreground">
                {t.help.gitDirtyDesc}
              </p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            {t.help.gitAlsoShows}
          </p>
        </div>
      ),
    },
    // Page 6: System Tray
    {
      title: t.help.trayTitle,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">{t.help.trayDesc}</p>
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
              <Monitor className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">{t.help.trayProjects}</p>
                <p className="text-sm text-muted-foreground">
                  {t.help.trayProjectsDesc}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
              <Play className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">{t.help.traySettings}</p>
                <p className="text-sm text-muted-foreground">
                  {t.help.traySettingsDesc}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-accent/20 rounded-lg">
              <Keyboard className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">{t.help.trayHotkey}</p>
                <p className="text-sm text-muted-foreground">
                  {t.help.trayHotkeyDesc}
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    // Page 7: Keyboard Shortcuts
    {
      title: t.help.shortcutsTitle,
      content: (
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-accent/20 rounded-lg">
            <p className="font-medium">{t.help.shortcutSearch}</p>
            <kbd className="px-2 py-1 bg-background rounded text-sm font-mono">
              /
            </kbd>
          </div>
          <div className="flex items-center justify-between p-3 bg-accent/20 rounded-lg">
            <p className="font-medium">{t.help.shortcutNavigate}</p>
            <div className="flex gap-1">
              <kbd className="px-2 py-1 bg-background rounded text-sm font-mono">
                ↑
              </kbd>
              <kbd className="px-2 py-1 bg-background rounded text-sm font-mono">
                ↓
              </kbd>
            </div>
          </div>
          <div className="flex items-center justify-between p-3 bg-accent/20 rounded-lg">
            <p className="font-medium">{t.help.shortcutOpen}</p>
            <kbd className="px-2 py-1 bg-background rounded text-sm font-mono">
              Enter
            </kbd>
          </div>
          <div className="flex items-center justify-between p-3 bg-accent/20 rounded-lg">
            <p className="font-medium">{t.help.shortcutClear}</p>
            <kbd className="px-2 py-1 bg-background rounded text-sm font-mono">
              Esc
            </kbd>
          </div>
        </div>
      ),
    },
  ];

  const handleClose = () => {
    setCurrentPage(0);
    onClose();
  };

  const goNext = () => {
    if (currentPage < helpPages.length - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goPrev = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const page = helpPages[currentPage];

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground flex items-center gap-2">
            <HelpCircle className="h-5 w-5" />
            {page.title}
          </DialogTitle>
        </DialogHeader>

        <div className="py-4 min-h-[280px]">{page.content}</div>

        <DialogFooter className="flex items-center justify-between sm:justify-between">
          <div className="text-sm text-muted-foreground">
            {currentPage + 1} / {helpPages.length}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={goPrev}
              disabled={currentPage === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              {t.help.previous}
            </Button>
            {currentPage === helpPages.length - 1 ? (
              <Button size="sm" onClick={handleClose}>
                {t.help.gotIt}
              </Button>
            ) : (
              <Button size="sm" onClick={goNext}>
                {t.help.next}
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
