import path from "node:path";
import { trySpawnList } from "./utils.mjs";

export const launchAndroidStudio = async (projectPath, trace) => {
  if (process.platform === "darwin") {
    await trySpawnList(
      [
        {
          cmd: "open",
          args: ["-a", "Android Studio", "--args", projectPath],
        },
      ],
      trace
    );
    return;
  }

  if (process.platform === "win32") {
    const candidates = [
      { cmd: "studio64.exe", args: [projectPath] },
      { cmd: "studio.exe", args: [projectPath] },
      {
        cmd: path.join(
          "C:\\",
          "Program Files",
          "Android",
          "Android Studio",
          "bin",
          "studio64.exe"
        ),
        args: [projectPath],
      },
    ];
    await trySpawnList(candidates, trace);
    return;
  }

  await trySpawnList(
    [
      { cmd: "studio", args: [projectPath] },
      { cmd: "android-studio", args: [projectPath] },
      { cmd: "studio.sh", args: [projectPath] },
    ],
    trace
  );
};
