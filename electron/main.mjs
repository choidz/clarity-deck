import { app, BrowserWindow } from "electron";
import log from "electron-log";
import { ProjectDatabase } from "./database.mjs";
import { setupIPCHandlers } from "./ipc-handlers.mjs";
import {
  createWindow,
  setQuitting,
  getMainWindow,
} from "./managers/window-manager.mjs";
import { createTray } from "./managers/tray-manager.mjs";
import { setupAutoUpdater } from "./managers/auto-updater.mjs";
import { registerGlobalHotkey, unregisterAllHotkeys } from "./managers/hotkey-manager.mjs";

// Set app user model id for Windows notifications
if (process.platform === "win32") {
  app.setAppUserModelId("Clarity Deck");
}

// Configure logging
log.transports.file.level = "info";
log.transports.console.level = "debug";

log.info("=".repeat(50));
log.info("[ClarityDeck] Application starting");
log.info(`[ClarityDeck] Platform: ${process.platform}`);
log.info(`[ClarityDeck] Electron: ${process.versions.electron}`);
log.info(`[ClarityDeck] Node: ${process.versions.node}`);
log.info("=".repeat(50));

/** @type {ProjectDatabase | null} */
let db = null;

/**
 * Initialize database
 */
function initDatabase() {
  try {
    db = new ProjectDatabase();
    log.info("[Main] Database initialized successfully");
    return db;
  } catch (error) {
    log.error(`[Main] Failed to initialize database: ${error.message}`);
    throw error;
  }
}

/**
 * Main application initialization
 */
app.whenReady().then(() => {
  log.info("[Main] App ready, initializing components");

  // Initialize database
  const database = initDatabase();

  // Create main window
  const mainWindow = createWindow(app);

  // Create system tray
  createTray(app);

  // Setup IPC handlers
  setupIPCHandlers(database);

  // Setup global hotkey (load from settings or use default)
  const savedHotkey = database.getSetting("globalHotkey", "CommandOrControl+Alt+E");
  registerGlobalHotkey(savedHotkey);

  // Setup auto-updater (only in production)
  if (app.isPackaged) {
    setupAutoUpdater(mainWindow);
  } else {
    log.info("[Main] Auto-updater disabled in development mode");
  }

  // macOS: Re-create window when dock icon is clicked
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      log.info("[Main] Re-creating window on activate");
      createWindow(app);
    }
  });

  log.info("[Main] Application initialized successfully");
});

/**
 * Handle window-all-closed event
 */
app.on("window-all-closed", () => {
  // On macOS, keep app running even when all windows are closed
  if (process.platform !== "darwin") {
    log.info("[Main] All windows closed, quitting application");
    app.quit();
  }
});

/**
 * Handle before-quit event
 */
app.on("before-quit", () => {
  log.info("[Main] Application quitting");
  setQuitting(true);

  // Unregister all global hotkeys
  unregisterAllHotkeys();

  // Close database connection
  if (db) {
    db.close();
  }
});

/**
 * Handle uncaught exceptions
 */
process.on("uncaughtException", (error) => {
  log.error(`[Main] Uncaught exception: ${error.message}`);
  log.error(error.stack);
});

/**
 * Handle unhandled promise rejections
 */
process.on("unhandledRejection", (reason) => {
  log.error(`[Main] Unhandled rejection: ${reason}`);
});

log.info("[Main] Main process script loaded");
