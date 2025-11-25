import { execFile } from "node:child_process";
import { promisify } from "node:util";
import log from "electron-log";

const execFileAsync = promisify(execFile);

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

/**
 * Run a git command safely
 */
const runGitCommand = async (cwd, args) => {
  try {
    const { stdout } = await execFileWithCodes("git", args, { cwd });
    return stdout.trim();
  } catch (error) {
    log.warn(`[GitScanner] git command failed: ${error.message}`);
    return null;
  }
};

/**
 * Scan Git status for a project
 */
export async function scanGitStatus(projectPath) {
  const result = {};

  // Get last commit date
  const lastCommitDate = await runGitCommand(projectPath, [
    "log",
    "-1",
    "--format=%cI",
  ]);
  if (lastCommitDate) {
    result.lastCommitDate = lastCommitDate;
  }

  // Get dirty status
  const gitStatus = await runGitCommand(projectPath, [
    "status",
    "--porcelain",
  ]);
  if (gitStatus !== null) {
    result.gitDirty = gitStatus.trim().length > 0;
  }

  // Get current branch
  const gitBranch = await runGitCommand(projectPath, [
    "rev-parse",
    "--abbrev-ref",
    "HEAD",
  ]);
  if (gitBranch) {
    result.gitBranch = gitBranch;
  }

  return result;
}
