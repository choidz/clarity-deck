import { spawnDetached } from "./utils.mjs";

export const launchXcode = async (projectPath) => {
  if (process.platform !== "darwin") {
    throw new Error("Xcode is only available on macOS.");
  }
  await spawnDetached("xed", [projectPath]);
};

export const launchEclipse = async (projectPath) => {
  await spawnDetached("eclipse", ["-data", projectPath]);
};
