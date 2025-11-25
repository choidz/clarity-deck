import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs/promises";
import log from "electron-log";

const spawnDetachedInCwd = (command, args, cwd) =>
  new Promise((resolve, reject) => {
    log.debug(
      `[ScriptRunner] Attempting to run: ${command} ${args?.join(" ") || ""} in ${cwd}`
    );
    const child = spawn(command, args, {
      detached: true,
      stdio: "ignore",
      shell: false,
      cwd,
    });

    child.once("error", (err) => {
      log.warn(`[ScriptRunner] Spawn error: ${err?.message || err}`);
      reject(err);
    });

    child.once("spawn", () => {
      log.info(`[ScriptRunner] Successfully spawned: ${command}`);
      child.unref();
      resolve(undefined);
    });
  });

/**
 * Detect which package manager is being used
 */
async function detectPackageManager(projectPath) {
  const pnpmLock = path.join(projectPath, "pnpm-lock.yaml");
  const yarnLock = path.join(projectPath, "yarn.lock");

  try {
    await fs.access(pnpmLock);
    return "pnpm";
  } catch {}

  try {
    await fs.access(yarnLock);
    return "yarn";
  } catch {}

  return "npm";
}

/**
 * Run a package.json script
 */
export async function runPackageScript(projectPath, script) {
  if (!projectPath) {
    throw new Error("Invalid project path");
  }
  if (!script) {
    throw new Error("Script name is required");
  }

  log.info(`[ScriptRunner] Running script "${script}" in: ${projectPath}`);

  const packageJsonPath = path.join(projectPath, "package.json");
  let packageJson;

  try {
    const raw = await fs.readFile(packageJsonPath, "utf8");
    packageJson = JSON.parse(raw);
  } catch {
    throw new Error("package.json not found or invalid");
  }

  if (!packageJson.scripts || !packageJson.scripts[script]) {
    throw new Error(`Script "${script}" not found in package.json`);
  }

  const pm = await detectPackageManager(projectPath);
  let cmd = pm;
  let args;

  if (pm === "yarn") {
    args = [script];
  } else {
    args = ["run", script];
  }

  log.info(`[ScriptRunner] Using package manager: ${pm}`);
  await spawnDetachedInCwd(cmd, args, projectPath);
}
