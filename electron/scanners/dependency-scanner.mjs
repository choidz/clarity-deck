import { execFile } from "node:child_process";
import path from "node:path";
import fs from "node:fs/promises";
import log from "electron-log";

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
 * Dependency checkers for various package managers
 */
const dependencyCheckers = [
  {
    name: "npm",
    detectFiles: ["package.json"],
    run: async (projectPath) => {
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
    run: async (projectPath) => {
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
    run: async (projectPath) => {
      const { stdout } = await execFileWithCodes(
        "pnpm",
        ["outdated", "--format", "json"],
        { cwd: projectPath },
        [1]
      );
      if (!stdout) return { outdated: false };
      const parsed = JSON.parse(stdout);
      const count =
        parsed && typeof parsed === "object" ? Object.keys(parsed).length : 0;
      return {
        outdated: count > 0,
        details: count > 0 ? `${count} package(s) behind` : undefined,
      };
    },
  },
  {
    name: "flutter",
    detectFiles: ["pubspec.yaml"],
    run: async (projectPath) => {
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
    run: async (projectPath) => {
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
    run: async (projectPath) => {
      const { stdout } = await execFileWithCodes(
        process.platform === "win32" ? "gradlew.bat" : "./gradlew",
        ["dependencyUpdates"],
        { cwd: projectPath },
        [0]
      );
      const outdated =
        /The following dependencies have later milestone versions/im.test(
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
    run: async (projectPath) => {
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

/**
 * Scan dependencies for a project
 */
export async function scanDependencies(projectPath) {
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
      const { outdated, details } = await checker.run(projectPath);
      return {
        dependencyOutdated: outdated,
        dependencyTool: checker.name,
        dependencyDetails: details,
      };
    } catch (error) {
      log.warn(
        `[DependencyScanner] ${checker.name} outdated check failed: ${error.message}`
      );
    }
    break;
  }

  return {};
}
