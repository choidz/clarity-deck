import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { trySpawnList } from "./utils.mjs";
import log from "electron-log";

const execFileAsync = promisify(execFile);

export const launchVisualStudio = async (projectPath, trace) => {
  if (process.platform === "darwin") {
    throw new Error("Visual Studio is not available on macOS.");
  }

  if (process.platform === "win32") {
    const candidates = [];

    // Try vswhere to locate devenv.exe
    try {
      const vswherePath = path.join(
        "C:\\",
        "Program Files (x86)",
        "Microsoft Visual Studio",
        "Installer",
        "vswhere.exe"
      );

      const { stdout } = await execFileAsync(vswherePath, [
        "-latest",
        "-products",
        "*",
        "-requires",
        "Microsoft.Component.MSBuild",
        "-property",
        "installationPath",
      ]);

      const installPath = stdout.trim();
      if (installPath) {
        const devEnvPath = path.join(
          installPath,
          "Common7",
          "IDE",
          "devenv.exe"
        );
        candidates.push({ cmd: devEnvPath, args: [projectPath] });
      }
    } catch (e) {
      log.warn(`[Launcher] vswhere failed: ${e?.message || e}`);
    }

    candidates.push(
      { cmd: "devenv.exe", args: [projectPath] },
      {
        cmd: path.join(
          "C:\\",
          "Program Files",
          "Microsoft Visual Studio",
          "2022",
          "Community",
          "Common7",
          "IDE",
          "devenv.exe"
        ),
        args: [projectPath],
      },
      {
        cmd: path.join(
          "C:\\",
          "Program Files",
          "Microsoft Visual Studio",
          "2022",
          "Professional",
          "Common7",
          "IDE",
          "devenv.exe"
        ),
        args: [projectPath],
      },
      {
        cmd: path.join(
          "C:\\",
          "Program Files",
          "Microsoft Visual Studio",
          "2022",
          "Enterprise",
          "Common7",
          "IDE",
          "devenv.exe"
        ),
        args: [projectPath],
      }
    );

    await trySpawnList(candidates, trace);
    return;
  }

  await trySpawnList(
    [{ cmd: "visual-studio", args: [projectPath] }],
    trace
  );
};
