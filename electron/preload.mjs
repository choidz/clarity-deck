import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("clarityDeck", {
  platform: process.platform,
  version: process.versions.electron,
  selectFolder: () => ipcRenderer.invoke("clarity:select-folder"),
  openIDE: ({ ide, projectPath }) =>
    ipcRenderer.invoke("clarity:open-ide", { ide, projectPath }),
  scanProject: (projectPath) =>
    ipcRenderer.invoke("clarity:scan-project", projectPath),
  openTerminal: (projectPath) =>
    ipcRenderer.invoke("clarity:open-terminal", projectPath),
  runScript: ({ projectPath, script }) =>
    ipcRenderer.invoke("clarity:run-script", { projectPath, script }),
  updateProjects: (projects) =>
    ipcRenderer.send("clarity:update-projects", projects),
  autoLaunch: {
    getStatus: () => ipcRenderer.invoke("clarity:get-auto-launch"),
    setStatus: (enabled) =>
      ipcRenderer.invoke("clarity:set-auto-launch", Boolean(enabled)),
  },
});
