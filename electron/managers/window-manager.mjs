import { BrowserWindow, shell, Menu } from "electron";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import log from "electron-log";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = !!process.env.VITE_DEV_SERVER_URL;
const rendererUrl = process.env.VITE_DEV_SERVER_URL
  ? process.env.VITE_DEV_SERVER_URL
  : pathToFileURL(path.join(__dirname, "../../dist/index.html")).toString();

let mainWindow = null;
let isQuitting = false;

const resolveIconPath = (app, fileName) => {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "build", fileName);
  }
  return path.join(__dirname, "..", "..", "build", fileName);
};

/**
 * Create the main application window
 */
export function createWindow(app) {
  if (mainWindow) {
    showMainWindow();
    return mainWindow;
  }

  log.info(`[WindowManager] Creating main window with URL: ${rendererUrl}`);

  // Remove default menu bar
  Menu.setApplicationMenu(null);

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1152,
    minHeight: 720,
    backgroundColor: "#0b0b0f",
    icon: resolveIconPath(
      app,
      process.platform === "win32" ? "clarity_48px.ico" : "clarity_24px.png"
    ),
    webPreferences: {
      preload: path.join(__dirname, "..", "preload.mjs"),
      contextIsolation: true,
      sandbox: false,
    },
  });

  mainWindow = win;

  win.loadURL(rendererUrl);

  if (isDev) {
    win.webContents.openDevTools({ mode: "detach" });
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  win.on("close", (event) => {
    if (isQuitting) {
      return;
    }
    event.preventDefault();
    win.hide();
    log.info("[WindowManager] Window hidden to tray");
  });

  win.on("closed", () => {
    mainWindow = null;
    log.info("[WindowManager] Window closed");
  });

  log.info("[WindowManager] Main window created successfully");
  return win;
}

/**
 * Show the main window (restore if minimized)
 */
export function showMainWindow() {
  if (!mainWindow) {
    return;
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
  log.info("[WindowManager] Main window shown");
}

/**
 * Get the main window instance
 */
export function getMainWindow() {
  return mainWindow;
}

/**
 * Set quitting flag
 */
export function setQuitting(value) {
  isQuitting = value;
  log.info(`[WindowManager] Quitting flag set to: ${value}`);
}
