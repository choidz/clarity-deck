import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("clarityDeck", {
  platform: process.platform,
  version: process.versions.electron,
  selectFolder: () => ipcRenderer.invoke("clarity:select-folder"),
  openVSCode: (projectPath) => ipcRenderer.invoke("clarity:open-vscode", projectPath),
});
