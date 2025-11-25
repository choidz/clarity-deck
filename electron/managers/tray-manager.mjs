import { Tray, Menu } from "electron";
import path from "node:path";
import { showMainWindow, setQuitting } from "./window-manager.mjs";
import { LAUNCHERS } from "../launchers/index.mjs";
import log from "electron-log";

let tray = null;
let recentProjects = [];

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
      label: "Open Dashboard",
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
            const ide = project.preferredIde || "vscode";
            const launcher = LAUNCHERS[ide] ?? LAUNCHERS.vscode;
            const trace = [];
            log.info(
              `[TrayManager] Opening project ${project.name} with ${ide}`
            );
            await launcher(project.path, trace);
          } catch (error) {
            log.error(
              `[TrayManager] Failed to open project: ${error.message}`
            );
          }
        },
      });
    }
  }

  items.push(
    { type: "separator" },
    {
      label: "Quit ClarityDeck",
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
export function updateRecentProjects(app, projects) {
  if (!Array.isArray(projects)) {
    log.warn("[TrayManager] Invalid projects array provided");
    return;
  }

  recentProjects = projects.map((p) => ({
    id: String(p.id),
    name: String(p.name ?? ""),
    path: String(p.path ?? ""),
    preferredIde: typeof p.preferredIde === "string" ? p.preferredIde : "vscode",
  }));

  refreshTrayMenu(app);
  log.info(`[TrayManager] Updated ${recentProjects.length} recent projects`);
}

/**
 * Get the tray instance
 */
export function getTray() {
  return tray;
}
