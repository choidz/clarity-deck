import pkg from "electron-updater";
const { autoUpdater } = pkg;
import log from "electron-log";

/**
 * Setup auto-updater
 */
export function setupAutoUpdater(mainWindow) {
  // Configure logger
  autoUpdater.logger = log;
  autoUpdater.logger.transports.file.level = "info";

  // Auto-download updates
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  log.info("[AutoUpdater] Initializing auto-updater");

  // Check for updates on startup (after 5 seconds)
  setTimeout(() => {
    autoUpdater.checkForUpdatesAndNotify();
  }, 5000);

  // Update available
  autoUpdater.on("update-available", (info) => {
    log.info(`[AutoUpdater] Update available: ${info.version}`);
    mainWindow?.webContents.send("update-available", {
      version: info.version,
      releaseDate: info.releaseDate,
    });
  });

  // Update downloaded
  autoUpdater.on("update-downloaded", (info) => {
    log.info(`[AutoUpdater] Update downloaded: ${info.version}`);
    mainWindow?.webContents.send("update-downloaded", {
      version: info.version,
    });
  });

  // Update not available
  autoUpdater.on("update-not-available", (info) => {
    log.info(`[AutoUpdater] Update not available. Current version: ${info.version}`);
  });

  // Error
  autoUpdater.on("error", (error) => {
    log.error(`[AutoUpdater] Error: ${error.message}`);
  });

  // Download progress
  autoUpdater.on("download-progress", (progressObj) => {
    log.debug(
      `[AutoUpdater] Download speed: ${progressObj.bytesPerSecond} - Downloaded ${progressObj.percent}%`
    );
    mainWindow?.webContents.send("update-progress", {
      percent: progressObj.percent,
      transferred: progressObj.transferred,
      total: progressObj.total,
    });
  });

  log.info("[AutoUpdater] Auto-updater configured successfully");
}

/**
 * Download update manually
 */
export async function downloadUpdate() {
  try {
    log.info("[AutoUpdater] Manually downloading update");
    await autoUpdater.downloadUpdate();
    return { success: true };
  } catch (error) {
    log.error(`[AutoUpdater] Failed to download update: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Install update and restart
 */
export function installUpdate() {
  log.info("[AutoUpdater] Installing update and restarting");
  autoUpdater.quitAndInstall(false, true);
}

/**
 * Check for updates manually
 */
export async function checkForUpdates() {
  try {
    log.info("[AutoUpdater] Manually checking for updates");
    const result = await autoUpdater.checkForUpdates();
    return {
      success: true,
      updateInfo: result?.updateInfo,
    };
  } catch (error) {
    log.error(`[AutoUpdater] Failed to check for updates: ${error.message}`);
    return { success: false, error: error.message };
  }
}
