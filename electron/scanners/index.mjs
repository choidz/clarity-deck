import fs from "node:fs/promises";
import { scanGitStatus } from "./git-scanner.mjs";
import { scanDependencies } from "./dependency-scanner.mjs";
import log from "electron-log";

/**
 * Scan a project's status (Git + Dependencies)
 */
export async function scanProjectStatus(projectPath) {
  const result = {
    scannedAt: new Date().toISOString(),
  };

  try {
    await fs.access(projectPath);
  } catch {
    throw new Error("Project path does not exist");
  }

  log.info(`[Scanner] Scanning project: ${projectPath}`);

  // Scan Git status
  try {
    const gitStatus = await scanGitStatus(projectPath);
    Object.assign(result, gitStatus);
  } catch (error) {
    log.warn(`[Scanner] Git scan failed: ${error.message}`);
  }

  // Scan Dependencies
  try {
    const depStatus = await scanDependencies(projectPath);
    Object.assign(result, depStatus);
  } catch (error) {
    log.warn(`[Scanner] Dependency scan failed: ${error.message}`);
  }

  log.info(`[Scanner] Scan complete for: ${projectPath}`);
  return result;
}
