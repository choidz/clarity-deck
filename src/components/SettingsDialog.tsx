import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Moon, Sun, Keyboard, RefreshCcw, Check, Monitor, Terminal, Play, Globe, EyeOff, Power } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { LANGUAGES, LanguageCode } from "@/locales";

export type TrayClickAction = "ide" | "terminal" | "script";

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  darkMode: boolean;
  onDarkModeChange: (darkMode: boolean) => void;
  autoScanOnLaunch: boolean;
  onAutoScanChange: (autoScan: boolean) => void;
  trayClickAction: TrayClickAction;
  onTrayClickActionChange: (action: TrayClickAction) => void;
  hideTerminal: boolean;
  onHideTerminalChange: (hide: boolean) => void;
}

export function SettingsDialog({
  open,
  onClose,
  darkMode,
  onDarkModeChange,
  autoScanOnLaunch,
  onAutoScanChange,
  trayClickAction,
  onTrayClickActionChange,
  hideTerminal,
  onHideTerminalChange,
}: SettingsDialogProps) {
  const { language, setLanguage, t } = useLanguage();
  const [hotkey, setHotkey] = useState("Ctrl+Alt+E");
  const [isRecording, setIsRecording] = useState(false);
  const [hotkeyStatus, setHotkeyStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [autoLaunch, setAutoLaunch] = useState(false);
  const [autoLaunchSupported, setAutoLaunchSupported] = useState(true);

  useEffect(() => {
    if (open) {
      loadHotkey();
      loadAutoLaunch();
    }
  }, [open]);

  const loadAutoLaunch = async () => {
    if (window.clarityDeck?.autoLaunch?.getStatus) {
      const result = await window.clarityDeck.autoLaunch.getStatus();
      setAutoLaunchSupported(result.supported);
      setAutoLaunch(result.enabled);
    }
  };

  const handleAutoLaunchChange = async () => {
    if (!window.clarityDeck?.autoLaunch?.setStatus) return;
    const newValue = !autoLaunch;
    const result = await window.clarityDeck.autoLaunch.setStatus(newValue);
    if (result.supported) {
      setAutoLaunch(result.enabled);
    }
  };

  const loadHotkey = async () => {
    if (window.clarityDeck?.hotkey?.get) {
      const result = await window.clarityDeck.hotkey.get();
      if (result.success && result.hotkey) {
        setHotkey(formatHotkeyForDisplay(result.hotkey));
      }
    }
  };

  const formatHotkeyForDisplay = (hotkey: string) => {
    return hotkey
      .replace("CommandOrControl", "Ctrl")
      .replace("Control", "Ctrl")
      .replace(/\+/g, " + ");
  };

  const formatHotkeyForElectron = (hotkey: string) => {
    return hotkey
      .replace(/\s*\+\s*/g, "+")
      .replace("Ctrl", "CommandOrControl");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isRecording) return;

    e.preventDefault();
    e.stopPropagation();

    // Block Windows/Meta key
    if (e.metaKey) return;

    const keys: string[] = [];

    // Handle modifiers (no Win key)
    if (e.ctrlKey) keys.push("Ctrl");
    if (e.altKey) keys.push("Alt");
    if (e.shiftKey) keys.push("Shift");

    // Get the actual key (not modifier)
    const key = e.key;
    const isModifier = ["Control", "Alt", "Shift", "Meta", "OS"].includes(key);

    if (!isModifier) {
      keys.push(key.length === 1 ? key.toUpperCase() : key);
    }

    // Need at least one modifier + one regular key
    if (keys.length > 1 && !isModifier) {
      const newHotkey = keys.join(" + ");
      setHotkey(newHotkey);
      setIsRecording(false);
      saveHotkey(newHotkey);
    }
  };

  const saveHotkey = async (newHotkey: string) => {
    if (!window.clarityDeck?.hotkey?.set) return;

    setHotkeyStatus("saving");
    const electronHotkey = formatHotkeyForElectron(newHotkey);
    const result = await window.clarityDeck.hotkey.set(electronHotkey);

    if (result.success) {
      setHotkeyStatus("saved");
      setTimeout(() => setHotkeyStatus("idle"), 2000);
    } else {
      setHotkeyStatus("error");
      setTimeout(() => setHotkeyStatus("idle"), 2000);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[450px] bg-card border-border max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground">{t.settings.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Language */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">{t.settings.language}</Label>
            <div className="flex gap-2">
              {LANGUAGES.map((lang) => (
                <Button
                  key={lang.code}
                  variant={language === lang.code ? "default" : "outline"}
                  className="flex-1 gap-2"
                  onClick={() => setLanguage(lang.code)}
                >
                  <Globe className="h-4 w-4" />
                  {lang.nativeName}
                </Button>
              ))}
            </div>
          </div>

          {/* Theme */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">{t.settings.theme}</Label>
            <div className="flex gap-2">
              <Button
                variant={!darkMode ? "default" : "outline"}
                className="flex-1 gap-2"
                onClick={() => onDarkModeChange(false)}
              >
                <Sun className="h-4 w-4" />
                {t.settings.light}
              </Button>
              <Button
                variant={darkMode ? "default" : "outline"}
                className="flex-1 gap-2"
                onClick={() => onDarkModeChange(true)}
              >
                <Moon className="h-4 w-4" />
                {t.settings.dark}
              </Button>
            </div>
          </div>

          {/* Startup Settings */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">{t.settings.startup}</Label>

            {/* Launch on Startup */}
            {autoLaunchSupported && (
              <div
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                  autoLaunch
                    ? "border-primary/50 bg-primary/5"
                    : "border-border hover:border-border/80"
                }`}
                onClick={handleAutoLaunchChange}
              >
                <div className="flex items-center gap-3">
                  <Power className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{t.settings.launchOnStartup}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.settings.launchOnStartupDesc}
                    </p>
                  </div>
                </div>
                <div
                  className={`w-5 h-5 rounded border flex items-center justify-center ${
                    autoLaunch
                      ? "bg-primary border-primary"
                      : "border-muted-foreground/30"
                  }`}
                >
                  {autoLaunch && <Check className="h-3 w-3 text-primary-foreground" />}
                </div>
              </div>
            )}

            {/* Auto Scan */}
            <div
              className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                autoScanOnLaunch
                  ? "border-primary/50 bg-primary/5"
                  : "border-border hover:border-border/80"
              }`}
              onClick={() => onAutoScanChange(!autoScanOnLaunch)}
            >
              <div className="flex items-center gap-3">
                <RefreshCcw className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{t.settings.autoScan}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.settings.autoScanDesc}
                  </p>
                </div>
              </div>
              <div
                className={`w-5 h-5 rounded border flex items-center justify-center ${
                  autoScanOnLaunch
                    ? "bg-primary border-primary"
                    : "border-muted-foreground/30"
                }`}
              >
                {autoScanOnLaunch && <Check className="h-3 w-3 text-primary-foreground" />}
              </div>
            </div>
          </div>

          {/* Global Hotkey */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">{t.settings.globalHotkey}</Label>
            <p className="text-xs text-muted-foreground">
              {t.settings.hotkeyDesc}
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Keyboard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={isRecording ? "Press keys..." : hotkey}
                  readOnly
                  onKeyDown={handleKeyDown}
                  onBlur={() => setIsRecording(false)}
                  className={`pl-10 bg-background border-border text-center font-mono ${
                    isRecording ? "ring-2 ring-primary" : ""
                  }`}
                  placeholder="Press keys..."
                />
              </div>
              <Button
                variant="outline"
                onClick={() => setIsRecording(!isRecording)}
              >
                {isRecording ? t.common.cancel : t.settings.change}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground/70">
              {t.settings.hotkeyHint}
            </p>
            {hotkeyStatus === "saved" && (
              <p className="text-xs text-green-500">{t.settings.hotkeySaved}</p>
            )}
            {hotkeyStatus === "error" && (
              <p className="text-xs text-destructive">{t.settings.hotkeyError}</p>
            )}
          </div>

          {/* Tray Click Action */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">{t.settings.trayAction}</Label>
            <p className="text-xs text-muted-foreground">
              {t.settings.trayActionDesc}
            </p>
            <div className="flex gap-2">
              <Button
                variant={trayClickAction === "ide" ? "default" : "outline"}
                className="flex-1 gap-2"
                onClick={() => onTrayClickActionChange("ide")}
              >
                <Monitor className="h-4 w-4" />
                {t.settings.trayIde}
              </Button>
              <Button
                variant={trayClickAction === "terminal" ? "default" : "outline"}
                className="flex-1 gap-2"
                onClick={() => onTrayClickActionChange("terminal")}
              >
                <Terminal className="h-4 w-4" />
                {t.settings.trayTerminal}
              </Button>
              <Button
                variant={trayClickAction === "script" ? "default" : "outline"}
                className="flex-1 gap-2"
                onClick={() => onTrayClickActionChange("script")}
              >
                <Play className="h-4 w-4" />
                {t.settings.trayScript}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground/70">
              {trayClickAction === "ide" && t.settings.trayIdeDesc}
              {trayClickAction === "terminal" && t.settings.trayTerminalDesc}
              {trayClickAction === "script" && t.settings.trayScriptDesc}
            </p>
          </div>

          {/* Hide Terminal */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">{t.settings.scriptRunner}</Label>
            <div
              className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                hideTerminal
                  ? "border-primary/50 bg-primary/5"
                  : "border-border hover:border-border/80"
              }`}
              onClick={() => onHideTerminalChange(!hideTerminal)}
            >
              <div className="flex items-center gap-3">
                <EyeOff className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{t.settings.hideTerminal}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.settings.hideTerminalDesc}
                  </p>
                </div>
              </div>
              <div
                className={`w-5 h-5 rounded border flex items-center justify-center ${
                  hideTerminal
                    ? "bg-primary border-primary"
                    : "border-muted-foreground/30"
                }`}
              >
                {hideTerminal && <Check className="h-3 w-3 text-primary-foreground" />}
              </div>
            </div>
            {hideTerminal && (
              <p className="text-xs text-amber-500">
                {t.settings.hideTerminalWarning}
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
