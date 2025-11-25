import { spawn } from "node:child_process";
import log from "electron-log";

const spawnDetached = (command, args) =>
  new Promise((resolve, reject) => {
    log.debug(
      `[TerminalManager] Attempting to spawn: ${command} ${args?.join(" ") || ""}`
    );
    const child = spawn(command, args, {
      detached: true,
      stdio: "ignore",
      shell: false,
    });

    child.once("error", (err) => {
      log.warn(`[TerminalManager] Spawn error: ${err?.message || err}`);
      reject(err);
    });

    child.once("spawn", () => {
      log.info(`[TerminalManager] Successfully spawned: ${command}`);
      child.unref();
      resolve(undefined);
    });
  });

const trySpawnList = async (candidates) => {
  for (const { cmd, args } of candidates) {
    try {
      await spawnDetached(cmd, args);
      return;
    } catch (e) {
      // Continue to next candidate
    }
  }
  throw new Error("No working terminal launcher found");
};

/**
 * Open a terminal at the specified project path
 */
export async function openTerminalAt(projectPath) {
  if (!projectPath) {
    throw new Error("Invalid project path");
  }

  log.info(`[TerminalManager] Opening terminal at: ${projectPath}`);

  if (process.platform === "darwin") {
    await spawnDetached("open", ["-a", "Terminal", projectPath]);
    return;
  }

  if (process.platform === "win32") {
    const cmd = process.env.COMSPEC || "cmd.exe";
    const args = ["/c", "start", "", "/D", projectPath, "cmd.exe"];
    await spawnDetached(cmd, args);
    return;
  }

  // Linux
  const candidates = [
    {
      cmd: "x-terminal-emulator",
      args: ["--working-directory", projectPath],
    },
    {
      cmd: "gnome-terminal",
      args: ["--working-directory", projectPath],
    },
    { cmd: "konsole", args: ["--workdir", projectPath] },
    { cmd: "kitty", args: ["--directory", projectPath] },
    { cmd: "alacritty", args: ["--working-directory", projectPath] },
    {
      cmd: "xterm",
      args: ["-e", `cd "${projectPath}" && ${process.env.SHELL || "bash"}`],
    },
  ];

  await trySpawnList(candidates);
}
