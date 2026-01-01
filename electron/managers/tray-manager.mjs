import { Tray, Menu, app } from "electron";
import path from "node:path";
import { showMainWindow, setQuitting } from "./window-manager.mjs";
import { LAUNCHERS } from "../launchers/index.mjs";
import { openTerminalAt } from "./terminal-manager.mjs";
import { runPackageScript } from "./script-runner.mjs";
import log from "electron-log";

// Tray menu translations
const trayTranslations = {
  en: {
    openDashboard: "Open Dashboard",
    quit: "Quit ClarityDeck",
  },
  ko: {
    openDashboard: "대시보드 열기",
    quit: "ClarityDeck 종료",
  },
};

function getTrayText() {
  const locale = currentLanguage || app.getLocale().split("-")[0];
  return trayTranslations[locale] || trayTranslations.en;
}


let tray = null;
let recentProjects = [];
let currentTrayClickAction = "ide"; // "ide" | "terminal" | "script"
let currentHideTerminal = false;
let currentLanguage = null; // User-selected language

const resolveIconPath = (app) => {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "build", "clarity_24px.png");
  }
  return path.join(process.cwd(), "build", "clarity_24px.png");
};

/**
 * Build the tray menu
 */
function buildTrayMenu(app) {
  const items = [
    {
      label: "ClarityDeck",
      enabled: false,
    },
    {
      label: getTrayText().openDashboard,
      click: () => {
        showMainWindow();
      },
    },
  ];

  if (recentProjects.length > 0) {
    items.push({ type: "separator" });
    for (const project of recentProjects) {
      items.push({
        label: project.name,
        click: async () => {
          try {
            log.info(`[TrayManager] Click action: ${currentTrayClickAction}`);
            log.info(`[TrayManager] Project scripts: ${JSON.stringify(project.scripts)}`);
            const favoriteScripts = (project.scripts || []).filter((s) => s.favorite);
            log.info(`[TrayManager] Favorite scripts: ${JSON.stringify(favoriteScripts)}`);

            if (currentTrayClickAction === "terminal") {
              log.info(`[TrayManager] Opening terminal at ${project.path}`);
              await openTerminalAt(project.path);
            } else if (currentTrayClickAction === "script") {
              // Run first favorite script
              const favoriteScripts = (project.scripts || []).filter((s) => s.favorite);
              if (favoriteScripts.length > 0) {
                const script = favoriteScripts[0];
                // Use script's workingDirectory if specified, otherwise use project path
                const workingDir = script.workingDirectory || project.path;
                log.info(
                  `[TrayManager] Running script ${script.name} at ${workingDir} (hideTerminal: ${currentHideTerminal})`
                );
                await runPackageScript(workingDir, script.command, {
                  hideTerminal: currentHideTerminal,
                  scriptName: script.name,
                  projectName: project.name,
                });
              } else {
                // Fallback to IDE if no favorite scripts
                log.info(`[TrayManager] No favorite scripts, opening IDE instead`);
                const ide = project.preferredIde || "vscode";
                const launcher = LAUNCHERS[ide] ?? LAUNCHERS.vscode;
                await launcher(project.path, []);
              }
            } else {
              // Default: open IDE
              const ide = project.preferredIde || "vscode";
              const launcher = LAUNCHERS[ide] ?? LAUNCHERS.vscode;
              log.info(
                `[TrayManager] Opening project ${project.name} with ${ide}`
              );
              await launcher(project.path, []);
            }
          } catch (error) {
            log.error(
              `[TrayManager] Failed to execute tray action: ${error.message}`
            );
          }
        },
      });
    }
  }

  items.push(
    { type: "separator" },
    {
      label: getTrayText().quit,
      click: () => {
        setQuitting(true);
        app.quit();
      },
    }
  );

  return Menu.buildFromTemplate(items);
}

/**
 * Refresh the tray menu
 */
function refreshTrayMenu(app) {
  if (!tray) return;
  tray.setToolTip("ClarityDeck");
  tray.setContextMenu(buildTrayMenu(app));
  log.debug("[TrayManager] Tray menu refreshed");
}

/**
 * Create the system tray
 */
export function createTray(app) {
  const iconPath = resolveIconPath(app);

  try {
    tray = new Tray(iconPath);
    tray.on("click", () => {
      showMainWindow();
    });
    refreshTrayMenu(app);
    log.info("[TrayManager] System tray created successfully");
    return tray;
  } catch (error) {
    log.error(`[TrayManager] Failed to create tray: ${error.message}`);
    return null;
  }
}

/**
 * Update recent projects list
 */
export function updateRecentProjects(app, projects, trayClickAction, hideTerminal) {
  if (!Array.isArray(projects)) {
    log.warn("[TrayManager] Invalid projects array provided");
    return;
  }

  // Update tray click action if provided
  if (trayClickAction && ["ide", "terminal", "script"].includes(trayClickAction)) {
    currentTrayClickAction = trayClickAction;
  }

  // Update hideTerminal setting
  if (typeof hideTerminal === "boolean") {
    currentHideTerminal = hideTerminal;
  }

  recentProjects = projects.map((p) => ({
    id: String(p.id),
    name: String(p.name ?? ""),
    path: String(p.path ?? ""),
    preferredIde: typeof p.preferredIde === "string" ? p.preferredIde : "vscode",
    scripts: Array.isArray(p.scripts)
      ? p.scripts.map((s) => ({
          id: String(s.id ?? ""),
          name: String(s.name ?? ""),
          command: String(s.command ?? ""),
          favorite: Boolean(s.favorite),
        }))
      : [],
  }));

  refreshTrayMenu(app);
  log.info(`[TrayManager] Updated ${recentProjects.length} recent projects (action: ${currentTrayClickAction})`);
}

/**
 * Set tray language and refresh menu
 */
export function setTrayLanguage(appInstance, language) {
  if (language && (language === "en" || language === "ko")) {
    currentLanguage = language;
    refreshTrayMenu(appInstance);
    log.info(`[TrayManager] Language set to: ${language}`);
  }
}

/**
 * Get the tray instance
 */
export function getTray() {
  return tray;
}
