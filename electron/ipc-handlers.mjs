import { ipcMain, dialog, app } from "electron";
import { ProjectDatabase } from "./database.mjs";
import { launchIDE } from "./launchers/index.mjs";
import { scanProjectStatus } from "./scanners/index.mjs";
import { scanFolderForProjects, detectProjectInfo } from "./scanners/folder-scanner.mjs";
import { openTerminalAt } from "./managers/terminal-manager.mjs";
import { runPackageScript } from "./managers/script-runner.mjs";
import { updateRecentProjects, setTrayLanguage } from "./managers/tray-manager.mjs";
import { downloadUpdate, installUpdate, checkForUpdates } from "./managers/auto-updater.mjs";
import { registerGlobalHotkey, getCurrentHotkey, updateHotkey } from "./managers/hotkey-manager.mjs";
import { GitManager } from "./managers/git-manager.mjs";
import log from "electron-log";

// Git manager instance
const gitManager = new GitManager();

/**
 * Setup all IPC handlers
 */
export function setupIPCHandlers(db) {
  log.info("[IPC] Registering IPC handlers");

  // Folder selection
  ipcMain.handle("clarity:select-folder", async () => {
    const result = await dialog.showOpenDialog({
      properties: ["openDirectory"],
    });
    return result.canceled ? null : result.filePaths[0] ?? null;
  });

  // Project CRUD operations
  ipcMain.handle("clarity:get-projects", async () => {
    try {
      const projects = db.getAllProjects();
      return { success: true, projects };
    } catch (error) {
      log.error(`[IPC] Failed to get projects: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("clarity:create-project", async (_event, project) => {
    try {
      const result = db.createProject(project);
      return result;
    } catch (error) {
      log.error(`[IPC] Failed to create project: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("clarity:update-project", async (_event, { id, updates }) => {
    try {
      const result = db.updateProject(id, updates);
      return result;
    } catch (error) {
      log.error(`[IPC] Failed to update project: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("clarity:delete-project", async (_event, id) => {
    try {
      const result = db.deleteProject(id);
      return result;
    } catch (error) {
      log.error(`[IPC] Failed to delete project: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  // Update projects sort order (for drag and drop)
  ipcMain.handle("clarity:update-projects-order", async (_event, orders) => {
    try {
      const result = db.updateProjectsOrder(orders);
      return result;
    } catch (error) {
      log.error(`[IPC] Failed to update projects order: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  // IDE launcher
  ipcMain.handle("clarity:open-ide", async (_event, { ide, projectPath }) => {
    try {
      if (!projectPath) throw new Error("Invalid project path");
      log.info(`[IPC] Opening IDE: ${ide} at ${projectPath}`);
      const result = await launchIDE(ide, projectPath);
      return result;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to launch IDE";
      log.error(`[IPC] ${message}`);
      return { success: false, error: message };
    }
  });

  // Project scanning
  ipcMain.handle("clarity:scan-project", async (_event, projectPath) => {
    try {
      const status = await scanProjectStatus(projectPath);
      return { success: true, status };
    } catch (error) {
      log.error(`[IPC] Failed to scan project: ${error.message}`);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to scan project",
      };
    }
  });

  ipcMain.handle("clarity:update-project-status", async (_event, { projectId, status }) => {
    try {
      const result = db.updateProjectStatus(projectId, status);
      return result;
    } catch (error) {
      log.error(`[IPC] Failed to update project status: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  // Terminal
  ipcMain.handle("clarity:open-terminal", async (_event, projectPath) => {
    try {
      await openTerminalAt(projectPath);
      return { success: true };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to open terminal";
      log.error(`[IPC] ${message}`);
      return { success: false, error: message };
    }
  });

  // Script runner
  ipcMain.handle("clarity:run-script", async (_event, payload) => {
    try {
      const { projectPath, script, hideTerminal, scriptName, projectName } = payload ?? {};
      await runPackageScript(projectPath, script, {
        hideTerminal: Boolean(hideTerminal),
        scriptName: scriptName || script,
        projectName: projectName || "",
      });
      return { success: true };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to run script";
      log.error(`[IPC] ${message}`);
      return { success: false, error: message };
    }
  });

  // Auto-launch settings
  ipcMain.handle("clarity:get-auto-launch", async () => {
    try {
      if (process.platform !== "darwin" && process.platform !== "win32") {
        return { supported: false, enabled: false };
      }
      const settings = app.getLoginItemSettings();
      return { supported: true, enabled: Boolean(settings.openAtLogin) };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to read auto-launch settings";
      log.error(`[IPC] ${message}`);
      return { supported: false, enabled: false, error: message };
    }
  });

  ipcMain.handle("clarity:set-auto-launch", async (_event, enabled) => {
    try {
      if (process.platform !== "darwin" && process.platform !== "win32") {
        return { supported: false, enabled: false };
      }
      app.setLoginItemSettings({
        openAtLogin: Boolean(enabled),
      });
      const settings = app.getLoginItemSettings();
      return { supported: true, enabled: Boolean(settings.openAtLogin) };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to update auto-launch settings";
      log.error(`[IPC] ${message}`);
      return { supported: false, enabled: false, error: message };
    }
  });

  // Get system locale
  ipcMain.handle("clarity:get-locale", () => {
    return app.getLocale();
  });

  // Set tray language
  ipcMain.handle("clarity:set-tray-language", (_event, language) => {
    setTrayLanguage(app, language);
    return { success: true };
  });

  // Recent projects for tray
  ipcMain.on("clarity:update-projects", (_event, payload) => {
    const { projects, trayClickAction, hideTerminal } = payload || {};
    updateRecentProjects(app, projects, trayClickAction, hideTerminal);
  });

  // Export/Import
  ipcMain.handle("clarity:export-projects", async () => {
    try {
      const result = await dialog.showSaveDialog({
        filters: [{ name: "JSON", extensions: ["json"] }],
        defaultPath: `clarity-backup-${Date.now()}.json`,
      });

      if (result.canceled) {
        return { success: false, canceled: true };
      }

      const exportResult = db.exportProjects();
      if (!exportResult.success) {
        return exportResult;
      }

      const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        projects: exportResult.projects,
      };

      const fs = await import("node:fs/promises");
      await fs.writeFile(result.filePath, JSON.stringify(data, null, 2));

      log.info(`[IPC] Exported projects to: ${result.filePath}`);
      return { success: true, path: result.filePath };
    } catch (error) {
      log.error(`[IPC] Failed to export projects: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("clarity:import-projects", async () => {
    try {
      const result = await dialog.showOpenDialog({
        filters: [{ name: "JSON", extensions: ["json"] }],
        properties: ["openFile"],
      });

      if (result.canceled) {
        return { success: false, canceled: true };
      }

      const fs = await import("node:fs/promises");
      const raw = await fs.readFile(result.filePaths[0], "utf8");
      const data = JSON.parse(raw);

      if (!data.projects || !Array.isArray(data.projects)) {
        throw new Error("Invalid backup file format");
      }

      const importResult = db.importProjects(data.projects);
      log.info(`[IPC] Imported ${data.projects.length} projects`);
      return importResult;
    } catch (error) {
      log.error(`[IPC] Failed to import projects: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  // Auto-updater
  ipcMain.handle("clarity:check-updates", async () => {
    return await checkForUpdates();
  });

  ipcMain.handle("clarity:download-update", async () => {
    return await downloadUpdate();
  });

  ipcMain.handle("clarity:install-update", () => {
    installUpdate();
    return { success: true };
  });

  // Folder scanning for project auto-detection
  ipcMain.handle("clarity:scan-folder", async (_event, { folderPath, maxDepth }) => {
    try {
      log.info(`[IPC] Scanning folder for projects: ${folderPath}`);
      const projects = await scanFolderForProjects(folderPath, { maxDepth: maxDepth || 3 });
      return { success: true, projects };
    } catch (error) {
      log.error(`[IPC] Failed to scan folder: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  // Batch create projects (for importing scanned projects)
  ipcMain.handle("clarity:batch-create-projects", async (_event, projects) => {
    try {
      const results = [];
      for (const project of projects) {
        const result = db.createProject(project);
        results.push({ id: project.id, ...result });
      }
      const successCount = results.filter((r) => r.success).length;
      log.info(`[IPC] Batch created ${successCount}/${projects.length} projects`);
      return { success: true, results, created: successCount };
    } catch (error) {
      log.error(`[IPC] Failed to batch create projects: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  // Detect project info from a single path
  ipcMain.handle("clarity:detect-project", async (_event, projectPath) => {
    try {
      log.info(`[IPC] Detecting project info: ${projectPath}`);
      const info = await detectProjectInfo(projectPath);
      if (info) {
        return { success: true, project: info };
      }
      return { success: true, project: null };
    } catch (error) {
      log.error(`[IPC] Failed to detect project: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  // Settings
  ipcMain.handle("clarity:get-settings", async () => {
    try {
      const result = db.getAllSettings();
      return result;
    } catch (error) {
      log.error(`[IPC] Failed to get settings: ${error.message}`);
      return { success: false, error: error.message, settings: {} };
    }
  });

  ipcMain.handle("clarity:get-setting", async (_event, { key, defaultValue }) => {
    try {
      const value = db.getSetting(key, defaultValue);
      return { success: true, value };
    } catch (error) {
      log.error(`[IPC] Failed to get setting: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("clarity:set-setting", async (_event, { key, value }) => {
    try {
      const result = db.setSetting(key, value);

      // Handle special settings
      if (key === "globalHotkey" && result.success) {
        updateHotkey(value);
      }

      return result;
    } catch (error) {
      log.error(`[IPC] Failed to set setting: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  // Global hotkey
  ipcMain.handle("clarity:get-hotkey", async () => {
    return { success: true, hotkey: getCurrentHotkey() };
  });

  ipcMain.handle("clarity:set-hotkey", async (_event, hotkey) => {
    const result = updateHotkey(hotkey);
    if (result.success) {
      db.setSetting("globalHotkey", hotkey);
    }
    return result;
  });

  // Logging
  ipcMain.handle("clarity:log-error", async (_event, { message, stack }) => {
    log.error(`[Renderer] ${message}`);
    if (stack) {
      log.error(`[Renderer] Stack: ${stack}`);
    }
    return { success: true };
  });

  // Project Groups
  ipcMain.handle("clarity:get-groups", async () => {
    try {
      const groups = db.getAllGroups();
      return { success: true, groups };
    } catch (error) {
      log.error(`[IPC] Failed to get groups: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("clarity:create-group", async (_event, group) => {
    try {
      const result = db.createGroup(group);
      return result;
    } catch (error) {
      log.error(`[IPC] Failed to create group: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("clarity:update-group", async (_event, { id, updates }) => {
    try {
      const result = db.updateGroup(id, updates);
      return result;
    } catch (error) {
      log.error(`[IPC] Failed to update group: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("clarity:delete-group", async (_event, id) => {
    try {
      const result = db.deleteGroup(id);
      return result;
    } catch (error) {
      log.error(`[IPC] Failed to delete group: ${error.message}`);
      return { success: false, error: error.message };
    }
  });

  // Git operations
  ipcMain.handle("clarity:git-status", async (_event, projectPath) => {
    return await gitManager.getStatus(projectPath);
  });

  ipcMain.handle("clarity:git-stage", async (_event, { projectPath, files }) => {
    return await gitManager.stageFiles(projectPath, files);
  });

  ipcMain.handle("clarity:git-unstage", async (_event, { projectPath, files }) => {
    return await gitManager.unstageFiles(projectPath, files);
  });

  ipcMain.handle("clarity:git-commit", async (_event, { projectPath, message }) => {
    return await gitManager.commit(projectPath, message);
  });

  ipcMain.handle("clarity:git-push", async (_event, { projectPath, remote, branch }) => {
    return await gitManager.push(projectPath, remote, branch);
  });

  ipcMain.handle("clarity:git-pull", async (_event, { projectPath, remote, branch }) => {
    return await gitManager.pull(projectPath, remote, branch);
  });

  ipcMain.handle("clarity:git-fetch", async (_event, { projectPath, remote, prune }) => {
    return await gitManager.fetch(projectPath, remote, prune);
  });

  ipcMain.handle("clarity:git-branches", async (_event, projectPath) => {
    return await gitManager.getBranches(projectPath);
  });

  ipcMain.handle("clarity:git-checkout", async (_event, { projectPath, branch }) => {
    return await gitManager.checkout(projectPath, branch);
  });

  ipcMain.handle("clarity:git-diff", async (_event, { projectPath, file, staged }) => {
    return await gitManager.getDiff(projectPath, file, staged);
  });

  ipcMain.handle("clarity:git-discard", async (_event, { projectPath, files }) => {
    return await gitManager.discardChanges(projectPath, files);
  });

  ipcMain.handle("clarity:git-log", async (_event, { projectPath, maxCount }) => {
    return await gitManager.getLog(projectPath, maxCount);
  });

  log.info("[IPC] All IPC handlers registered successfully");
}
