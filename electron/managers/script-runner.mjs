import { spawn } from "node:child_process";
import { Notification } from "electron";
import log from "electron-log";

/**
 * Run a command in a new terminal window or hidden in background
 * @param {string} projectPath - The project directory path
 * @param {string} command - The command to run
 * @param {Object} options - Options
 * @param {boolean} options.hideTerminal - If true, run in background without terminal window
 * @param {string} options.scriptName - Script name for notifications
 * @param {string} options.projectName - Project name for notifications
 */
export async function runPackageScript(projectPath, command, options = {}) {
  if (!projectPath) {
    throw new Error("Invalid project path");
  }
  if (!command) {
    throw new Error("Command is required");
  }

  const { hideTerminal = false, scriptName = command, projectName = "" } = options;

  log.info(`[ScriptRunner] Running command "${command}" in: ${projectPath} (hideTerminal: ${hideTerminal})`);

  return new Promise((resolve, reject) => {
    let child;

    if (hideTerminal) {
      // Run in background without terminal window
      // Use cmd.exe with detached: false and windowsHide: true
      // The key is NOT using detached: true which creates a new console group
      child = spawn("cmd.exe", ["/c", command], {
        cwd: projectPath,
        detached: false,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
        shell: false,
      });

      let stderrOutput = "";

      // Capture stderr for error reporting
      if (child.stderr) {
        child.stderr.on("data", (data) => {
          stderrOutput += data.toString();
          // Keep only last 500 chars
          if (stderrOutput.length > 500) {
            stderrOutput = stderrOutput.slice(-500);
          }
        });
      }

      // Monitor process exit
      child.on("exit", (code, signal) => {
        const displayName = projectName ? `${projectName}: ${scriptName}` : scriptName;

        if (code === 0) {
          // Success
          log.info(`[ScriptRunner] Script completed successfully: ${scriptName}`);
          showNotification({
            title: "Script Completed",
            body: `✓ ${displayName}`,
          });
        } else if (code !== null) {
          // Error exit
          log.error(`[ScriptRunner] Script failed with code ${code}: ${scriptName}`);
          const errorMsg = stderrOutput.trim().split("\n").pop() || `Exit code: ${code}`;
          showNotification({
            title: "Script Failed",
            body: `✗ ${displayName}\n${errorMsg}`,
          });
        } else if (signal) {
          // Killed by signal
          log.warn(`[ScriptRunner] Script killed by signal ${signal}: ${scriptName}`);
          showNotification({
            title: "Script Terminated",
            body: `${displayName} was terminated (${signal})`,
          });
        }
      });

      child.on("error", (err) => {
        log.error(`[ScriptRunner] Script error: ${err.message}`);
        showNotification({
          title: "Script Error",
          body: `✗ ${scriptName}\n${err.message}`,
        });
      });

      // Don't wait for exit, just confirm it started
      child.once("spawn", () => {
        log.info(`[ScriptRunner] Command started in background`);
        showNotification({
          title: "Script Started",
          body: `▶ ${projectName ? `${projectName}: ` : ""}${scriptName}`,
        });
        // Note: unref() not called with detached: false
        // Process will be attached to parent but no terminal window
        resolve();
      });

      child.once("error", (err) => {
        reject(err);
      });
    } else {
      // Windows: open new cmd window and run command
      child = spawn("cmd.exe", ["/c", "start", "cmd.exe", "/k", command], {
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
    }
  });
}

/**
 * Show a Windows notification
 */
function showNotification({ title, body }) {
  try {
    if (Notification.isSupported()) {
      const notification = new Notification({
        title,
        body,
        silent: false,
      });
      notification.show();
    }
  } catch (error) {
    log.error(`[ScriptRunner] Failed to show notification: ${error.message}`);
  }
}
