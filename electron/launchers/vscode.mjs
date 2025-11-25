import path from "node:path";
import { trySpawnList } from "./utils.mjs";

export const launchVSCode = async (projectPath, trace) => {
  if (!projectPath) {
    throw new Error("Invalid project path");
  }

  if (process.platform === "darwin") {
    await trySpawnList(
      [{ cmd: "open", args: ["-a", "Visual Studio Code", projectPath] }],
      trace
    );
    return;
  }

  if (process.platform === "win32") {
    const candidates = [];
    const local = process.env.LOCALAPPDATA
      ? path.join(
          process.env.LOCALAPPDATA,
          "Programs",
          "Microsoft VS Code",
          "bin",
          "code.cmd"
        )
      : null;
    const pf = process.env["ProgramFiles"]
      ? path.join(
          process.env["ProgramFiles"],
          "Microsoft VS Code",
          "bin",
          "code.cmd"
        )
      : null;
    const exe = process.env.LOCALAPPDATA
      ? path.join(
          process.env.LOCALAPPDATA,
          "Programs",
          "Microsoft VS Code",
          "Code.exe"
        )
      : null;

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
