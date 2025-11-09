import { app, BrowserWindow, shell, ipcMain, dialog } from "electron";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawn } from "node:child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = !!process.env.VITE_DEV_SERVER_URL;
const rendererUrl = process.env.VITE_DEV_SERVER_URL
  ? process.env.VITE_DEV_SERVER_URL
  : pathToFileURL(path.join(__dirname, "../dist/index.html")).toString();
console.log("[ClarityDeck] Renderer URL:", rendererUrl);

const launchVSCode = (projectPath) =>
  new Promise((resolve, reject) => {
    if (!projectPath) {
      reject(new Error("Invalid project path"));
      return;
    }

    if (process.platform === "darwin") {
      const child = spawn("open", ["-a", "Visual Studio Code", projectPath], {
        detached: true,
        stdio: "ignore",
      });

      child.once("error", (err) => {
        reject(
          new Error(
            `Failed to launch Visual Studio Code via 'open': ${err.message}`
          )
        );
      });

      child.once("spawn", () => {
        child.unref();
        resolve();
      });
      return;
    }

    const commands =
      process.platform === "win32" ? ["code.cmd", "code.exe"] : ["code"];

    const trySpawn = (index) => {
      if (index >= commands.length) {
        reject(
          new Error(
            "VS Code CLI not found. Add 'code' to PATH or configure a custom launcher."
          )
        );
        return;
      }

      const child = spawn(commands[index], [projectPath], {
        detached: true,
        stdio: "ignore",
      });

      child.once("error", () => {
        trySpawn(index + 1);
      });

      child.once("spawn", () => {
        child.unref();
        resolve();
      });
    };

    trySpawn(0);
  });

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: "#0b0b0f",
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),
      contextIsolation: true,
      sandbox: false,
    },
  });

  win.loadURL(rendererUrl);

  if (isDev) {
    win.webContents.openDevTools({ mode: "detach" });
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
};

app.whenReady().then(() => {
  createWindow();

  ipcMain.handle("clarity:select-folder", async () => {
    const result = await dialog.showOpenDialog({
      properties: ["openDirectory"],
    });
    return result.canceled ? null : result.filePaths[0] ?? null;
  });

  ipcMain.handle("clarity:open-vscode", async (_event, projectPath) => {
    try {
      await launchVSCode(projectPath);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error launching VS Code",
      };
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
