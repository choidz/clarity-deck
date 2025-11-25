import { trySpawnList } from "./utils.mjs";

export const launchIntelliJ = async (projectPath, trace) => {
  if (process.platform === "darwin") {
    await trySpawnList(
      [{ cmd: "open", args: ["-a", "IntelliJ IDEA", projectPath] }],
      trace
    );
    return;
  }
  await trySpawnList([{ cmd: "idea", args: [projectPath] }], trace);
};

export const launchWebStorm = async (projectPath, trace) => {
  if (process.platform === "darwin") {
    await trySpawnList(
      [{ cmd: "open", args: ["-a", "WebStorm", projectPath] }],
      trace
    );
    return;
  }
  await trySpawnList([{ cmd: "webstorm", args: [projectPath] }], trace);
};

export const launchRider = async (projectPath, trace) => {
  if (process.platform === "darwin") {
    await trySpawnList(
      [{ cmd: "open", args: ["-a", "Rider", projectPath] }],
      trace
    );
    return;
  }
  await trySpawnList([{ cmd: "rider", args: [projectPath] }], trace);
};

export const launchPyCharm = async (projectPath, trace) => {
  if (process.platform === "darwin") {
    await trySpawnList(
      [{ cmd: "open", args: ["-a", "PyCharm", projectPath] }],
      trace
    );
    return;
  }
  await trySpawnList([{ cmd: "pycharm", args: [projectPath] }], trace);
};
