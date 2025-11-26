import { spawn } from "node:child_process";
import log from "electron-log";

/**
 * Run a command in a new terminal window
 */
export async function runPackageScript(projectPath, command) {
  if (!projectPath) {
    throw new Error("Invalid project path");
  }
  if (!command) {
    throw new Error("Command is required");
  }

  log.info(`[ScriptRunner] Running command "${command}" in: ${projectPath}`);

  return new Promise((resolve, reject) => {
    // Windows: open new cmd window and run command
    const child = spawn("cmd.exe", ["/c", "start", "cmd.exe", "/k", command], {
      cwd: projectPath,
      detached: true,
      stdio: "ignore",
    });

    child.once("error", (err) => {
      log.error(`[ScriptRunner] Failed to run command: ${err.message}`);
      reject(err);
    });

    child.once("spawn", () => {
      log.info(`[ScriptRunner] Command started successfully`);
      child.unref();
      resolve();
    });
  });
}
