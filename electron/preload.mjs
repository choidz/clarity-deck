import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("clarityDeck", {
  platform: process.platform,
  version: process.versions.electron,
  selectFolder: () => ipcRenderer.invoke("clarity:select-folder"),
  openIDE: ({ ide, projectPath }) =>
    ipcRenderer.invoke("clarity:open-ide", { ide, projectPath }),
  scanProject: (projectPath) => ipcRenderer.invoke("clarity:scan-project", projectPath),
});
