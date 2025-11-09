import { app, BrowserWindow, shell, ipcMain, dialog } from "electron";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawn, execFile } from "node:child_process";
import fs from "node:fs/promises";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = !!process.env.VITE_DEV_SERVER_URL;
const rendererUrl = process.env.VITE_DEV_SERVER_URL
  ? process.env.VITE_DEV_SERVER_URL
  : pathToFileURL(path.join(__dirname, "../dist/index.html")).toString();
console.log("[ClarityDeck] Renderer URL:", rendererUrl);

const execFileWithCodes = (command, args, options = {}, allowedExitCodes = []) =>
  new Promise((resolve, reject) => {
    execFile(command, args, options, (error, stdout, stderr) => {
      if (error && !allowedExitCodes.includes(error.code)) {
        reject(error);
        return;
      }
      resolve({
        stdout: stdout?.toString() ?? "",
        stderr: stderr?.toString() ?? "",
        code: error?.code ?? 0,
      });
    });
  });

const runGitCommand = async (cwd, args) => {
  try {
    const { stdout } = await execFileWithCodes("git", args, { cwd });
    return stdout.trim();
  } catch (error) {
    console.warn("[ClarityDeck] git command failed:", error.message);
    return null;
  }
};

const scanProjectStatus = async (projectPath) => {
  const result = {
    scannedAt: new Date().toISOString(),
  };
  try {
    await fs.access(projectPath);
  } catch {
    throw new Error("Project path does not exist");
  }

  const dependencyCheckers = [
    {
      name: "npm",
      detectFiles: ["package.json"],
      run: async () => {
        const { stdout } = await execFileWithCodes(
          "npm",
          ["outdated", "--json"],
          { cwd: projectPath },
          [1]
        );
        if (!stdout) return { outdated: false };
        const parsed = JSON.parse(stdout);
        if (!parsed || Object.keys(parsed).length === 0) {
          return { outdated: false };
        }
        return {
          outdated: true,
          details: `${Object.keys(parsed).length} package(s) behind`,
        };
      },
    },
    {
      name: "yarn",
      detectFiles: ["package.json", "yarn.lock"],
      run: async () => {
        const { stdout } = await execFileWithCodes(
          "yarn",
          ["outdated", "--json"],
          { cwd: projectPath },
          [0, 1]
        );
        if (!stdout) return { outdated: false };
        const lines = stdout
          .split("\n")
          .map((line) => {
            try {
              return JSON.parse(line);
            } catch {
              return null;
            }
          })
          .filter(Boolean);
        const outdatedLines = lines.filter(
          (line) => line?.type === "table" && Array.isArray(line?.data?.body)
        );
        const count =
          outdatedLines.reduce(
            (acc, line) => acc + (line.data.body?.length ?? 0),
            0
          ) ?? 0;
        return {
          outdated: count > 0,
          details: count > 0 ? `${count} package(s) behind` : undefined,
        };
      },
    },
    {
      name: "pnpm",
      detectFiles: ["pnpm-lock.yaml"],
      run: async () => {
        const { stdout } = await execFileWithCodes(
          "pnpm",
          ["outdated", "--format", "json"],
          { cwd: projectPath },
          [1]
        );
        if (!stdout) return { outdated: false };
        const parsed = JSON.parse(stdout);
        const count =
          parsed && typeof parsed === "object"
            ? Object.keys(parsed).length
            : 0;
        return {
          outdated: count > 0,
          details: count > 0 ? `${count} package(s) behind` : undefined,
        };
      },
    },
    {
      name: "flutter",
      detectFiles: ["pubspec.yaml"],
      run: async () => {
        const { stdout } = await execFileWithCodes(
          "flutter",
          ["pub", "outdated", "--json"],
          { cwd: projectPath },
          [0, 1]
        );
        if (!stdout) return { outdated: false };
        const parsed = JSON.parse(stdout);
        const packages =
          parsed?.packages?.filter((pkg) => pkg.upgradeable ?? false) ?? [];
        return {
          outdated: packages.length > 0,
          details:
            packages.length > 0
              ? `${packages.length} package(s) upgradeable`
              : undefined,
        };
      },
    },
    {
      name: "pip",
      detectFiles: ["requirements.txt", "pyproject.toml", "poetry.lock"],
      run: async () => {
        const { stdout } = await execFileWithCodes(
          "pip",
          ["list", "--outdated", "--format", "json"],
          { cwd: projectPath },
          [0]
        );
        if (!stdout) return { outdated: false };
        const parsed = JSON.parse(stdout);
        const count = Array.isArray(parsed) ? parsed.length : 0;
        return {
          outdated: count > 0,
          details: count > 0 ? `${count} package(s) behind` : undefined,
        };
      },
    },
    {
      name: "gradle",
      detectFiles: ["build.gradle", "build.gradle.kts"],
      run: async () => {
        const { stdout } = await execFileWithCodes(
          process.platform === "win32" ? "gradlew.bat" : "./gradlew",
          ["dependencyUpdates"],
          { cwd: projectPath },
          [0]
        );
        const outdated = /The following dependencies have later milestone versions/im.test(
          stdout
        );
        return {
          outdated,
          details: outdated ? "Check dependencyUpdates report" : undefined,
        };
      },
    },
    {
      name: "cocoapods",
      detectFiles: ["Podfile"],
      run: async () => {
        const result = await execFileWithCodes(
          "pod",
          ["outdated"],
          { cwd: projectPath },
          [0, 1]
        );
        const outdated = /The following dependencies are outdated/im.test(
          result.stdout
        );
        return {
          outdated,
          details: outdated ? "Run pod update" : undefined,
        };
      },
    },
  ];

  const lastCommitDate = await runGitCommand(projectPath, [
    "log",
    "-1",
    "--format=%cI",
  ]);
  if (lastCommitDate) {
    result.lastCommitDate = lastCommitDate;
  }

  const gitStatus = await runGitCommand(projectPath, [
    "status",
    "--porcelain",
  ]);
  if (gitStatus !== null) {
    result.gitDirty = gitStatus.trim().length > 0;
  }

  const gitBranch = await runGitCommand(projectPath, [
    "rev-parse",
    "--abbrev-ref",
    "HEAD",
  ]);
  if (gitBranch) {
    result.gitBranch = gitBranch;
  }

  for (const checker of dependencyCheckers) {
    const detected = checker.detectFiles
      ? await Promise.all(
          checker.detectFiles.map(async (file) => {
            try {
              await fs.access(path.join(projectPath, file));
              return true;
            } catch {
              return false;
            }
          })
        ).then((results) => results.every(Boolean))
      : false;
    if (!detected) continue;
    try {
      const { outdated, details } = await checker.run();
      result.dependencyOutdated = outdated;
      result.dependencyTool = checker.name;
      result.dependencyDetails = details;
    } catch (error) {
      console.warn(`[ClarityDeck] ${checker.name} outdated check failed:`, error.message);
    }
    break;
  }

  return result;
};

const spawnDetached = (command, args) =>
  new Promise((resolve, reject) => {
    console.log("[ClarityDeck][IDE] spawn try:", command, args?.join(" ") ?? "");
    const child = spawn(command, args, {
      detached: true,
      stdio: "ignore",
      shell: false,
    });

    child.once("error", (err) => {
      console.warn("[ClarityDeck][IDE] spawn error:", command, err?.message || err);
      reject(err);
    });

    child.once("spawn", () => {
      console.log("[ClarityDeck][IDE] spawn success:", command);
      child.unref();
      resolve(undefined);
    });
  });

const trySpawnList = async (candidates, trace) => {
  for (const { cmd, args } of candidates) {
    const entry = { cmd, args, ok: false };
    trace?.push(entry);
    try {
      await spawnDetached(cmd, args);
      entry.ok = true;
      return;
    } catch (e) {
      entry.error = e instanceof Error ? e.message : String(e);
    }
  }
  throw new Error("No working launcher found");
};

const launchVSCode = async (projectPath, trace) => {
  if (!projectPath) {
    throw new Error("Invalid project path");
  }

  if (process.platform === "darwin") {
    await trySpawnList([{ cmd: "open", args: ["-a", "Visual Studio Code", projectPath] }], trace);
    return;
  }

  if (process.platform === "win32") {
    const candidates = [];
    const local = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Programs", "Microsoft VS Code", "bin", "code.cmd") : null;
    const pf = process.env["ProgramFiles"] ? path.join(process.env["ProgramFiles"], "Microsoft VS Code", "bin", "code.cmd") : null;
    const exe = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Programs", "Microsoft VS Code", "Code.exe") : null;
    candidates.push({ cmd: "code", args: [projectPath] });
    candidates.push({ cmd: "code.cmd", args: [projectPath] });
    candidates.push({ cmd: "code.exe", args: [projectPath] });
    if (local) candidates.push({ cmd: local, args: [projectPath] });
    if (pf) candidates.push({ cmd: pf, args: [projectPath] });
    if (exe) candidates.push({ cmd: exe, args: [projectPath] });
    await trySpawnList(candidates, trace);
    return;
  }

  await trySpawnList([{ cmd: "code", args: [projectPath] }], trace);
};

const LAUNCHERS = {
  vscode: launchVSCode,
  intellij: async (projectPath, trace) => {
    if (process.platform === "darwin") {
      await trySpawnList([{ cmd: "open", args: ["-a", "IntelliJ IDEA", projectPath] }], trace);
      return;
    }
    await trySpawnList([{ cmd: "idea", args: [projectPath] }], trace);
  },
  webstorm: async (projectPath, trace) => {
    if (process.platform === "darwin") {
      await trySpawnList([{ cmd: "open", args: ["-a", "WebStorm", projectPath] }], trace);
      return;
    }
    await trySpawnList([{ cmd: "webstorm", args: [projectPath] }], trace);
  },
  androidstudio: async (projectPath, trace) => {
    if (process.platform === "darwin") {
      // Android Studio needs args forwarded explicitly to open a project folder.
      await trySpawnList([{ cmd: "open", args: ["-a", "Android Studio", "--args", projectPath] }], trace);
      return;
    }
    if (process.platform === "win32") {
      const candidates = [
        { cmd: "studio64.exe", args: [projectPath] },
        { cmd: "studio.exe", args: [projectPath] },
        { cmd: path.join("C:\\", "Program Files", "Android", "Android Studio", "bin", "studio64.exe"), args: [projectPath] },
      ];
      await trySpawnList(candidates, trace);
      return;
    }
    await trySpawnList([{ cmd: "studio" , args: [projectPath] }, { cmd: "android-studio", args: [projectPath] }, { cmd: "studio.sh", args: [projectPath] }], trace);
  },
  xcode: async (projectPath) => {
    if (process.platform !== "darwin") {
      throw new Error("Xcode is only available on macOS.");
    }
    await spawnDetached("xed", [projectPath]);
  },
  visualstudio: async (projectPath, trace) => {
    if (process.platform === "darwin") {
      throw new Error("Visual Studio is not available on macOS.");
    }
    if (process.platform === "win32") {
      // Try vswhere to locate devenv.exe, then common install paths.
      const candidates = [];
      try {
        const vswherePath = path.join("C:\\", "Program Files (x86)", "Microsoft Visual Studio", "Installer", "vswhere.exe");
        const { stdout } = await execFileWithCodes(vswherePath, [
          "-latest",
          "-products",
          "*",
          "-requires",
          "Microsoft.Component.MSBuild",
          "-property",
          "installationPath",
        ], {}, [0]);
        const installPath = stdout.trim();
        if (installPath) {
          const dev = path.join(installPath, "Common7", "IDE", "devenv.exe");
          candidates.push({ cmd: dev, args: [projectPath] });
        }
      } catch (e) {
        console.warn("[ClarityDeck][IDE] vswhere failed:", e?.message || e);
      }
      candidates.push(
        { cmd: "devenv.exe", args: [projectPath] },
        { cmd: path.join("C:\\", "Program Files", "Microsoft Visual Studio", "2022", "Community", "Common7", "IDE", "devenv.exe"), args: [projectPath] },
        { cmd: path.join("C:\\", "Program Files", "Microsoft Visual Studio", "2022", "Professional", "Common7", "IDE", "devenv.exe"), args: [projectPath] },
        { cmd: path.join("C:\\", "Program Files", "Microsoft Visual Studio", "2022", "Enterprise", "Common7", "IDE", "devenv.exe"), args: [projectPath] },
      );
      await trySpawnList(candidates, trace);
      return;
    }
    await trySpawnList([{ cmd: "visual-studio", args: [projectPath] }], trace);
  },
  eclipse: async (projectPath) => {
    await spawnDetached("eclipse", ["-data", projectPath]);
  },
  rider: async (projectPath, trace) => {
    if (process.platform === "darwin") {
      await trySpawnList([{ cmd: "open", args: ["-a", "Rider", projectPath] }], trace);
      return;
    }
    await trySpawnList([{ cmd: "rider", args: [projectPath] }], trace);
  },
  pycharm: async (projectPath, trace) => {
    if (process.platform === "darwin") {
      await trySpawnList([{ cmd: "open", args: ["-a", "PyCharm", projectPath] }], trace);
      return;
    }
    await trySpawnList([{ cmd: "pycharm", args: [projectPath] }], trace);
  },
};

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

  ipcMain.handle("clarity:open-ide", async (_event, { ide, projectPath }) => {
    try {
      if (!projectPath) throw new Error("Invalid project path");
      const launcher = LAUNCHERS[ide] ?? LAUNCHERS.vscode;
      const trace = [];
      console.log("[ClarityDeck][IDE] open request:", { ide, projectPath, platform: process.platform });
      await launcher(projectPath, trace);
      return { success: true, tried: trace };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to launch IDE";
      console.warn("[ClarityDeck][IDE] open failed:", message);
      return { success: false, error: message };
    }
  });

  ipcMain.handle("clarity:scan-project", async (_event, projectPath) => {
    try {
      const status = await scanProjectStatus(projectPath);
      return { success: true, status };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to scan project",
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
