import { spawn } from "node:child_process";
import log from "electron-log";

/**
 * Spawn a detached process
 */
export const spawnDetached = (command, args) =>
  new Promise((resolve, reject) => {
    log.debug(`[Launcher] Attempting to spawn: ${command} ${args?.join(" ") || ""}`);
    const child = spawn(command, args, {
      detached: true,
      stdio: "ignore",
      shell: false,
    });

    child.once("error", (err) => {
      log.warn(`[Launcher] Spawn error for ${command}: ${err?.message || err}`);
      reject(err);
    });

    child.once("spawn", () => {
      log.info(`[Launcher] Successfully spawned: ${command}`);
      child.unref();
      resolve(undefined);
    });
  });

/**
 * Try spawning from a list of candidates
 */
export const trySpawnList = async (candidates, trace) => {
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
